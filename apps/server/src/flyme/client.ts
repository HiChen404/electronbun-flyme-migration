import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { z } from "zod";

const root =
  process.env.FLYME_WORKER_DIR ?? resolve(import.meta.dir, "../../native");
const binary = join(root, "flyme-webkit");
const integer = z.number().int().nonnegative();
const dir = z.object({
  dirName: z.string(),
  fileNum: integer,
  id: integer,
  parentId: z.number().int().nullish(),
  userId: integer,
});
const file = z.object({
  dirId: integer,
  fileName: z.string(),
  id: integer,
  isVideo: z.boolean(),
  md5: z.string().nullish(),
  shootTime: z.number().nullish(),
  size: integer,
  url: z.string().min(1),
  userId: integer,
});
const group = z.object({ count: integer, years: z.array(integer) });
const page = z.object({
  count: integer,
  end: z.union([z.literal(0), z.literal(1)]),
  rows: z.array(z.unknown()),
});
export type Media = z.infer<typeof file>;
export type Album = z.infer<typeof dir> & {
  files: Media[];
  path: string[];
  videos: number;
  bytes: number;
};
export type Library = Awaited<ReturnType<typeof scan>>;
export class UserError extends Error {}
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new UserError(message);
  }
}
export async function pickFolder() {
  const child = Bun.spawn([binary, "--pick"], {
    stderr: "ignore",
    stdout: "pipe",
  });
  const text = await new Response(child.stdout).text();
  ensure((await child.exited) === 0, "无法打开文件夹选择器");
  return z.string().parse(JSON.parse(text).value);
}
export function openClient() {
  const child = spawn(binary, [join(root, "album.js")], {
    stdio: ["pipe", "pipe", "ignore"],
  });
  const lines = createInterface({ input: child.stdout })[
    Symbol.asyncIterator
  ]();
  child.on("error", () => child.stdout.destroy());
  child.stdin.on("error", () => child.kill());
  function close() {
    child.kill();
  }
  async function request(command: object): Promise<unknown> {
    ensure(!child.killed && child.exitCode === null, "请重新连接 Flyme");
    const timer = setTimeout(
      close,
      "login" in command ? 300_000 : "restore" in command ? 30_000 : 45_000
    );
    try {
      child.stdin.write(`${JSON.stringify(command)}\n`);
      const line = await lines.next();
      ensure(!line.done, "连接已结束，请重新登录");
      const result = JSON.parse(line.value).value;
      ensure(result !== false, "未能读取云相册，请重新登录或检查网络");
      return result;
    } finally {
      clearTimeout(timer);
    }
  }
  return { close, request };
}
export type RequestPage = ReturnType<typeof openClient>["request"];
async function pages<T extends { id: number }>(
  request: RequestPage,
  kind: string,
  schema: z.ZodType<T>,
  id?: number
) {
  const rows: T[] = [];
  let count: number | undefined;
  const seen = new Set<number>();
  for (;;) {
    const data = page.parse(await request({ id, kind, offset: rows.length }));
    count ??= data.count;
    ensure(data.count === count, "清单数量发生变化，请重新读取");
    for (const item of data.rows) {
      const row = schema.parse(item);
      ensure(!seen.has(row.id), "发现重复分页，请重新读取");
      seen.add(row.id);
      rows.push(row);
    }
    if (data.end === 1) {
      ensure(rows.length === count, "云端清单不完整");
      return rows;
    }
    ensure(data.rows.length && rows.length < count, "分页未完成，请重新读取");
  }
}
const invalidName = /[/\\\p{Cc}]/u;
export function safeName(name: string) {
  ensure(
    name &&
      name !== "." &&
      name !== ".." &&
      !invalidName.test(name) &&
      Buffer.byteLength(name) <= 255,
    "发现无法安全保存的名称，请检查云端文件名"
  );
  return name;
}
export async function scan(
  request: RequestPage,
  progress: (done: number, total: number, album?: string) => void
) {
  const timeline = group.parse(await request({ kind: "group" }));
  const dirs = await pages(request, "dir", dir);
  const user = dirs[0]?.userId;
  const albums: Album[] = [];
  const ids = new Set<number>();
  const paths = new Set<string>();
  for (const album of dirs) {
    const path = [safeName(album.dirName)];
    let parent = album.parentId;
    while (parent && parent > 0) {
      const ancestor = dirs.find((item) => item.id === parent);
      ensure(
        ancestor && path.length < dirs.length,
        "相册层级异常，请检查云端目录"
      );
      path.unshift(safeName(ancestor.dirName));
      parent = ancestor.parentId;
    }
    const key = path.join("/").normalize("NFC").toLowerCase();
    ensure(!paths.has(key), "有相册在本地同名，请先调整名称");
    paths.add(key);
    const files = await pages(request, "file", file, album.id);
    ensure(
      album.userId === user && files.length === album.fileNum,
      "相册数量或账号已变化"
    );
    let videos = 0,
      bytes = 0;
    for (const f of files) {
      ensure(f.userId === user && f.dirId === album.id, "文件归属发生变化");
      safeName(f.fileName);
      ids.add(f.id);
      if (f.isVideo) {
        videos += 1;
      }
      bytes += f.size;
    }
    albums.push({ ...album, bytes, files, path, videos });
    progress(albums.length, dirs.length, path.join(" / "));
  }
  const years = timeline.years.reduce((a, b) => a + b, 0);
  const count = albums.reduce((sum, a) => sum + a.fileNum, 0);
  const account = createHash("sha256").update(String(user)).digest("hex");
  return {
    account,
    albums,
    consistent:
      count === timeline.count &&
      years === timeline.count &&
      ids.size === timeline.count,
    count,
    timeline: timeline.count,
    unique: ids.size,
    years,
  };
}
