import { randomUUID } from "node:crypto";
import { realpath, rm, stat, statfs } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import {
  createArchiveStore,
  createSessionStore,
  db,
  parseSessionCookies,
  type SessionCookie,
} from "@flyme-archive/db";
import { desktopOrigins, env } from "@flyme-archive/env/server";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import {
  type Album,
  ensure,
  type Library,
  openClient,
  pickFolder,
  scan,
  UserError,
} from "./flyme/client";
import { isCookieHeader } from "./flyme/cookie";
import {
  cleanupLegacyTemp,
  type Entry,
  exportFiles,
  identity,
  removeStaging,
} from "./flyme/transfer";

interface Report {
  account: string;
  complete: boolean;
  created: number;
  device: string;
  id: string;
  ids: number[];
  items: Entry[];
  reason?: string;
  root: string;
  total: number;
}
const actions = z.object({
  cookie: z.string().max(16_384).optional(),
  copies: z.array(z.string()).optional(),
  id: z.string().optional(),
  ids: z.array(z.number().int()).optional(),
  keep: z.boolean().optional(),
  mode: z.enum([
    "status",
    "login",
    "restore",
    "logout",
    "disconnect",
    "choose",
    "start",
    "pause",
    "continue",
    "stop",
    "resume",
    "history",
    "clear",
    "clearData",
    "uninstall",
    "open",
  ]),
  remember: z.boolean().optional(),
});
function snapshot(albums: Album[]) {
  return JSON.stringify(
    albums.map((a) => [a.id, a.path, a.files.map(identity).sort()]).sort()
  );
}
function reportStore() {
  const store = createArchiveStore(db);
  return {
    all: () =>
      store.all().flatMap((row) => {
        try {
          return [JSON.parse(row.data) as Report];
        } catch {
          return [];
        }
      }),
    clear: () => store.clear(),
    write: (report: Report) =>
      store.write({
        created: report.created,
        data: JSON.stringify(report),
        id: report.id,
      }),
  };
}
async function device(root: string) {
  const s = await stat(root);
  ensure(
    s.isDirectory() && (await realpath(root)) === root,
    "请重新选择文件夹"
  );
  return [s.dev, s.ino].join(":");
}
export function migrationRoutes() {
  const api = new Hono();
  const history = reportStore();
  const sessions = createSessionStore(db);
  let client: ReturnType<typeof openClient> | undefined;
  let library: Library | undefined;
  let root = "",
    volume = "",
    problem = "",
    phase = "",
    current = "",
    done = 0,
    total = 0,
    free = 0,
    bytesDone = 0,
    bytesTotal = 0;
  let paused = false,
    stop = false,
    rebind = false;
  let result: Report | undefined;
  function progress(n: number, max: number, label = "") {
    done = n;
    total = max;
    current = label;
  }
  function resetBytes() {
    bytesDone = 0;
    bytesTotal = 0;
  }
  function close() {
    client?.close();
    client = undefined;
    library = undefined;
    current = "";
    result = undefined;
    resetBytes();
  }
  process.once("exit", close);
  async function connect({
    cookie,
    restore,
    remember,
  }: {
    cookie?: string;
    remember: boolean;
    restore?: SessionCookie[];
  }) {
    ensure(
      !cookie || isCookieHeader(cookie),
      "Cookie 格式不正确，请重新复制请求头中 Cookie 后面的完整内容"
    );
    if (!remember) {
      sessions.clear();
    }
    close();
    client = openClient();
    try {
      if (restore?.length) {
        await client.request({ restore, silent: true });
      } else {
        await client.request({ login: cookie ?? "" });
      }
      phase = "正在读取相册";
      library = await scan(client.request, progress);
      ensure(library.albums.length > 0, "这个账号里没有可迁移的相册");
      if (remember) {
        try {
          const saved = parseSessionCookies(
            await client.request({ session: true })
          );
          if (saved.length) {
            sessions.save({
              account: library.account,
              cookies: saved,
              updatedAt: Date.now(),
            });
          }
        } catch {
          // A successful migration is still useful even if the session could
          // not be remembered; the next launch simply asks for login again.
        }
      }
    } catch (error) {
      close();
      throw error;
    }
  }
  function priorNames(account: string) {
    const previous = new Map<string, string>();
    for (const old of history.all()) {
      if (
        old.account !== account ||
        old.root !== root ||
        old.device !== volume
      ) {
        continue;
      }
      for (const e of old.items ?? []) {
        if ((e.sha256 || e.state === "saved") && !previous.has(e.key)) {
          previous.set(e.key, basename(e.path));
        }
      }
    }
    return previous;
  }
  async function migrate(ids: number[], copies: string[]) {
    ensure(library && client, "请先登录");
    ensure(
      root && (await device(root)) === volume,
      "请接回原来的磁盘或重新选择文件夹"
    );
    const { account, albums } = library;
    const selected = albums.filter((a) => ids.includes(a.id));
    ensure(
      selected.length && selected.length === ids.length,
      "所选相册已变化，请刷新"
    );
    ensure(
      selected.length !== albums.length || library.consistent,
      "云端总数与文件清单不一致，暂不能全量下载。请重新连接核对，或只选择部分相册。"
    );
    const report: Report = {
      account,
      complete: false,
      created: Date.now(),
      device: volume,
      id: randomUUID(),
      ids,
      items: [],
      root,
      total: selected.reduce((n, a) => n + a.fileNum, 0),
    };
    result = report;
    history.write(report);
    bytesDone = 0;
    bytesTotal = selected.reduce((n, a) => n + a.bytes, 0);
    const previous = priorNames(account);
    try {
      progress(0, report.total);
      phase = "正在核对已有文件";
      const checkpoint = async () => {
        while (paused && !stop) {
          await Bun.sleep(250);
        }
        ensure(!stop, "已停止，已保存的文件会保留");
        ensure((await device(root)) === volume, "请接回原来的磁盘后继续");
      };
      await exportFiles({
        albums: selected,
        checkpoint,
        copies: new Set(copies),
        previous,
        request: client.request,
        root,
        update(entry, album) {
          phase = "正在保存文件";
          current = album.path.join(" / ");
          report.items.push(entry);
          done += 1;
          bytesDone += entry.size;
          if (done % 10 === 0 || entry.path !== entry.original) {
            history.write(report);
          }
        },
        verifyPhase() {
          phase = "正在复核本地文件";
        },
      });
      phase = "正在复核云端清单";
      const fresh = await scan(async (cmd) => {
        await checkpoint();
        return client?.request(cmd);
      }, progress);
      await checkpoint();
      ensure(account === fresh.account, "账号发生变化，请重新登录");
      const all = selected.length === albums.length;
      const scope = all
        ? fresh.albums
        : fresh.albums.filter((a) => ids.includes(a.id));
      library = fresh;
      ensure(
        snapshot(selected) === snapshot(scope) && (!all || fresh.consistent),
        "云端清单发生变化或总数不一致，请重新核对"
      );
      report.complete =
        report.items.length === report.total &&
        report.items.every((e) => e.verified ?? !!e.sha256);
    } catch (error) {
      report.reason =
        error instanceof UserError
          ? error.message
          : "任务中断，请检查网络和磁盘后继续";
      throw error;
    } finally {
      history.write(report);
    }
  }
  function launch(label: string, operation: () => Promise<void>) {
    phase = label;
    stop = false;
    paused = false;
    problem = "";
    current = "";
    resetBytes();
    progress(0, 0);
    operation()
      .catch((error) => {
        if (stop) {
          problem = "已停止。已经保存的文件会保留。";
        } else {
          problem =
            error instanceof UserError
              ? error.message
              : "操作失败，请检查网络、官网登录和磁盘权限";
        }
      })
      .finally(() => {
        phase = "";
        paused = false;
      });
  }
  function status() {
    return {
      current,
      done,
      downloadedBytes: bytesDone,
      free,
      library: library && {
        account: library.account.slice(0, 12),
        albums: library.albums.map((a) => ({
          bytes: a.bytes,
          count: a.fileNum,
          id: a.id,
          name: a.path.join(" / "),
          videos: a.videos,
        })),
        consistent: library.consistent,
        timeline: library.timeline,
        unique: library.unique,
      },
      paused,
      phase,
      problem,
      remembered: sessions.get() !== undefined,
      result: phase ? undefined : result,
      root,
      total,
      totalBytes: bytesTotal,
    };
  }
  async function clearAllData() {
    const reports = history.all();
    const roots = [
      ...new Set(reports.map((report) => report.root).filter(Boolean)),
    ];
    const dirs = [
      ...new Set(
        reports.flatMap((report) =>
          (report.items ?? []).map((item) => dirname(item.path))
        )
      ),
    ];
    sessions.clear();
    close();
    root = "";
    free = 0;
    rebind = false;
    await Promise.all([
      ...roots.map((path) => removeStaging(path).catch(() => undefined)),
      ...dirs.map((path) => cleanupLegacyTemp(path, true)),
    ]);
    const cache = process.env.FLYME_CACHE_DIR?.trim();
    if (cache) {
      await rm(join(cache, "staging"), {
        force: true,
        recursive: true,
      }).catch(() => undefined);
    }
    history.clear();
    result = undefined;
  }
  async function openUninstaller() {
    const path = process.env.FLYME_UNINSTALLER?.trim();
    ensure(path, "当前环境没有卸载器，请手动删除应用并清理本地数据");
    const info = await stat(path).catch(() => null);
    ensure(info?.isFile(), "没有找到卸载器，请手动删除应用并清理本地数据");
    Bun.spawn([path], {
      stderr: "ignore",
      stdin: "ignore",
      stdout: "ignore",
    });
  }
  async function chooseFolder(keep: boolean | undefined) {
    phase = "请选择保存位置";
    try {
      const selection = await pickFolder();
      if (selection) {
        const path = await realpath(selection);
        const disk = await statfs(path);
        volume = await device(path);
        root = path;
        free = disk.bavail * disk.bsize;
        rebind = !!keep;
        if (!keep) {
          result = undefined;
        }
      }
    } finally {
      phase = "";
    }
  }
  async function dispatch({
    mode,
    id,
    cookie,
    ids,
    copies,
    keep,
    remember,
  }: z.infer<typeof actions>) {
    switch (mode) {
      case "clear":
        history.clear();
        result = undefined;
        break;
      case "logout":
      case "disconnect":
        sessions.clear();
        close();
        root = "";
        free = 0;
        rebind = false;
        break;
      case "login":
        rebind = false;
        launch("请在 Flyme 官网窗口完成登录", () =>
          connect({ cookie: cookie ?? "", remember: remember ?? true })
        );
        break;
      case "restore": {
        const saved = sessions.get();
        if (!saved) {
          break;
        }
        launch("正在恢复登录", () =>
          connect({ remember: true, restore: saved.cookies })
        );
        break;
      }
      case "clearData":
        await clearAllData();
        break;
      case "uninstall":
        await openUninstaller();
        break;
      case "choose":
        await chooseFolder(keep);
        break;
      case "open":
        ensure(root && (await device(root)) === volume, "保存目录不可用");
        if (process.platform === "darwin") {
          Bun.spawn(["/usr/bin/open", root]);
        } else if (process.platform === "win32") {
          Bun.spawn(["explorer", root]);
        } else {
          Bun.spawn(["xdg-open", root]);
        }
        break;
      case "start":
        rebind = false;
        launch("准备下载", () => migrate(ids ?? [], []));
        break;
      case "resume": {
        const old = history.all().find((r) => r.id === id);
        ensure(old && library?.account === old.account, "请先登录原来的账号");
        if (!rebind) {
          try {
            volume = await device(old.root);
            root = old.root;
          } catch {
            ensure(root, "原来的保存位置不可用，请重新选择文件夹后再继续");
            volume = await device(root);
          }
        }
        ensure(root, "请选择保存位置");
        rebind = false;
        launch("准备继续", () => migrate(old.ids, copies ?? []));
        break;
      }
      default:
        throw new UserError("不支持的操作");
    }
  }
  function stopTask() {
    stop = true;
    paused = false;
    if (!library) {
      client?.close();
    }
  }
  const key = process.env.FLYME_APP_KEY ?? "1";
  return api.post("/", bodyLimit({ maxSize: 2_000_000 }), async (c) => {
    const origin = c.req.header("origin");
    if (
      !(origin && [env.CORS_ORIGIN, ...desktopOrigins].includes(origin)) ||
      c.req.header("x-flyme-app") !== key
    ) {
      return c.json({ error: "来源无效" }, 403);
    }
    c.header("Cache-Control", "no-store");
    const parsed = actions.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: "请求无效" }, 400);
    }
    const { mode } = parsed.data;
    try {
      if (mode === "status") {
        return c.json(status());
      }
      if (mode === "history") {
        return c.json({ history: history.all() });
      }
      if (mode === "pause" || mode === "continue") {
        paused = mode === "pause";
        return c.json(status());
      }
      if (mode === "stop") {
        stopTask();
        return c.json(status());
      }
      ensure(!phase, "请等待当前操作完成");
      problem = "";
      await dispatch(parsed.data);
      return c.json(status());
    } catch (error) {
      return c.json(
        { error: error instanceof UserError ? error.message : "操作失败" },
        400
      );
    }
  });
}
