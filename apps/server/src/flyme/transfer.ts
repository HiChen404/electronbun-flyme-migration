import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import {
  constants,
  copyFile,
  link,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  realpath,
  rm,
  rmdir,
  stat,
  statfs,
  unlink,
} from "node:fs/promises";
import { join, parse } from "node:path";
import { pipeline } from "node:stream/promises";
import {
  type Album,
  ensure,
  type Media,
  type RequestPage,
  safeName,
  UserError,
} from "./client";

const digestPrefix = /^[a-f0-9]{32}/i;

export interface Entry {
  error?: string;
  key: string;
  original: string;
  path: string;
  sha256?: string;
  size: number;
  state: "saved" | "reused" | "conflict" | "failed" | "unchecked";
  time?: number | null;
  verified?: boolean;
  video: boolean;
}

function failureReason(error: unknown) {
  if (error instanceof Error) {
    if (error.name === "TimeoutError") {
      return "下载超时";
    }
    if (error.message === "checksum") {
      return "下载内容的 MD5 与云端不一致";
    }
    if (error.message === "download") {
      return "下载连接失败";
    }
    if (error.message === "download-url") {
      return "下载地址异常";
    }
    return error.message;
  }
  return "下载失败";
}
export function identity(f: Media) {
  return [f.dirId, f.id, f.size, f.md5?.slice(0, 32), f.fileName].join(":");
}
export async function inspect(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return;
    }
    throw error;
  }
}
async function verify(path: string, file: Media) {
  const info = await inspect(path);
  if (!info?.isFile() || info.size !== file.size) {
    return;
  }
  const md5 = createHash("md5"),
    sha = createHash("sha256");
  const handle = await open(path, constants.O_NOFOLLOW);
  for await (const chunk of handle.createReadStream()) {
    md5.update(chunk);
    sha.update(chunk);
  }
  const digest = md5.digest("hex");
  const expected = file.md5?.slice(0, 32).toLowerCase();
  if (expected && digest !== expected) {
    return;
  }
  return {
    sha256: sha.digest("hex"),
    verified: digestPrefix.test(file.md5 ?? ""),
  };
}
async function save(
  request: RequestPage,
  file: Media,
  path: string,
  staging: string
) {
  let url: URL;
  try {
    url = new URL(String(await request({ key: file.url })));
  } catch (error) {
    throw new Error("download-url", { cause: error });
  }
  if (url.protocol !== "https:" || !url.hostname.endsWith(".aliyuncs.com")) {
    throw new Error("download-url");
  }
  const temp = join(staging, `${randomUUID()}.part`);
  try {
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(1_800_000),
    });
    if (!(response.ok && response.body)) {
      throw new Error("download");
    }
    await pipeline(
      response.body,
      createWriteStream(temp, { flags: "wx", mode: 0o600 })
    );
    const checked = await verify(temp, file);
    if (!checked) {
      throw new Error("checksum");
    }
    try {
      await link(temp, path);
    } catch (error) {
      if (
        !["ENOTSUP", "EPERM", "EOPNOTSUPP"].includes(
          (error as NodeJS.ErrnoException).code ?? ""
        )
      ) {
        throw error;
      }
      await copyFile(temp, path, constants.COPYFILE_EXCL);
    }
    return checked;
  } finally {
    await unlink(temp).catch(() => undefined);
  }
}
export async function folder(root: string, parts: string[]) {
  let current = root;
  for (const part of parts) {
    current = join(current, safeName(part));
    if (!(await inspect(current))) {
      await mkdir(current, { mode: 0o700 });
    }
    ensure(
      (await lstat(current)).isDirectory() &&
        (await realpath(current)).normalize() === current.normalize(),
      "目录被替换或存在同名文件，请检查保存位置"
    );
  }
  return current;
}
export interface TransferOptions {
  albums: Album[];
  checkpoint: () => Promise<void>;
  copies: Set<string>;
  previous: Map<string, string>;
  request: RequestPage;
  root: string;
  update: (entry: Entry, album: Album) => void;
  verifyPhase: () => void;
}
function localKey(value: string) {
  return value.normalize("NFC").toLowerCase();
}
const staleStagingMs = 24 * 60 * 60 * 1000;
const legacyTemp = /^\.[0-9a-f-]{36}\.part$/;

async function sameVolume(left: string, right: string) {
  if (process.platform === "win32") {
    return parse(left).root.toLowerCase() === parse(right).root.toLowerCase();
  }
  return (await stat(left)).dev === (await stat(right)).dev;
}

async function stagingBase(root: string) {
  const cache = process.env.FLYME_CACHE_DIR?.trim();
  if (cache) {
    try {
      await mkdir(cache, { mode: 0o700, recursive: true });
      if (await sameVolume(cache, root)) {
        return join(cache, "staging");
      }
    } catch {
      // Fall back to a hidden directory on the destination volume.
    }
  }
  return join(root, ".flyme-archive-tmp");
}

export async function cleanupLegacyTemp(dir: string, force = false) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (!(entry.isFile() && legacyTemp.test(entry.name))) {
      continue;
    }
    const path = join(dir, entry.name);
    const info = await stat(path).catch(() => null);
    if (force || (info && Date.now() - info.mtimeMs > staleStagingMs)) {
      await unlink(path).catch(() => undefined);
    }
  }
}

async function createStaging(root: string) {
  const base = await stagingBase(root);
  await mkdir(base, { mode: 0o700, recursive: true });
  for (const entry of await readdir(base, { withFileTypes: true })) {
    if (!entry.name.startsWith("run-")) {
      continue;
    }
    const path = join(base, entry.name);
    const info = await stat(path).catch(() => null);
    if (info && Date.now() - info.mtimeMs > staleStagingMs) {
      await rm(path, { force: true, recursive: true }).catch(() => undefined);
    }
  }
  const dir = await mkdtemp(join(base, "run-"));
  return {
    cleanup: async () => {
      await rm(dir, { force: true, recursive: true });
      await rmdir(base).catch(() => undefined);
    },
    dir,
  };
}

export async function removeStaging(root: string) {
  const base = await stagingBase(root);
  const entries = await readdir(base, { withFileTypes: true }).catch(() => []);
  await Promise.all(
    entries
      .filter((entry) => entry.name.startsWith("run-"))
      .map((entry) =>
        rm(join(base, entry.name), { force: true, recursive: true }).catch(
          () => undefined
        )
      )
  );
  await rmdir(base).catch(() => undefined);
}
async function planEntry(
  file: Media,
  dir: string,
  reserved: Set<string>,
  { previous, copies }: TransferOptions
) {
  const key = identity(file);
  const name = previous.get(key) ?? file.fileName;
  let path = join(dir, safeName(name));
  const original = join(dir, file.fileName);
  const exists = await inspect(path);
  const checked = exists ? await verify(path, file) : undefined;
  const sha = checked?.sha256;
  const duplicate = reserved.has(localKey(path));
  let conflict = duplicate || (!!exists && !checked);
  if (conflict && copies.has(key)) {
    const { name: stem, ext } = parse(file.fileName);
    let index = 2;
    do {
      path = join(dir, safeName(`${stem} (${index})${ext}`));
      index += 1;
    } while (reserved.has(localKey(path)) || (await inspect(path)));
    conflict = false;
  }
  reserved.add(localKey(path));
  const entry: Entry = {
    key,
    original,
    path,
    sha256: conflict || duplicate ? undefined : sha,
    size: file.size,
    state: conflict
      ? "conflict"
      : checked && !duplicate
        ? "reused"
        : "unchecked",
    time: file.shootTime,
    verified: conflict || duplicate ? false : (checked?.verified ?? false),
    video: file.isVideo,
  };
  return entry;
}
async function plan(options: TransferOptions) {
  const { albums, root, checkpoint } = options;
  const items: { entry: Entry; file: Media; album: Album }[] = [];
  const reserved = new Set<string>();
  for (const album of albums) {
    await checkpoint();
    const dir = await folder(root, album.path);
    await cleanupLegacyTemp(dir);
    for (const file of album.files) {
      await checkpoint();
      const entry = await planEntry(file, dir, reserved, options);
      items.push({ album, entry, file });
    }
  }
  const required = items.reduce(
    (n, { entry }) => n + (entry.state === "unchecked" ? entry.size : 0),
    0
  );
  const disk = await statfs(root);
  ensure(
    required <= disk.bavail * disk.bsize,
    "目标磁盘空间不足，请清理空间后继续"
  );
  return items;
}
async function transfer(
  request: RequestPage,
  file: Media,
  entry: Entry,
  checkpoint: TransferOptions["checkpoint"],
  staging: string
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const checked = await save(request, file, entry.path, staging);
      entry.error = undefined;
      entry.sha256 = checked.sha256;
      entry.verified = checked.verified;
      entry.state = "saved";
      break;
    } catch (error) {
      if (error instanceof UserError) {
        throw error;
      }
      if ((error as NodeJS.ErrnoException).code === "ENOSPC") {
        throw new UserError("磁盘空间不足，请清理后继续", { cause: error });
      }
      entry.state = "failed";
      entry.error = failureReason(error);
      if (error instanceof Error && error.message === "download-url") {
        break;
      }
      if (attempt < 2) {
        await Bun.sleep(500 * 2 ** attempt);
        await checkpoint();
      }
    }
  }
}
export async function exportFiles(options: TransferOptions) {
  const staging = await createStaging(options.root);
  try {
    const items = await plan(options);
    const { request, root, checkpoint, update } = options;
    for (const { file, entry, album } of items) {
      await checkpoint();
      if (entry.state === "unchecked") {
        await folder(root, album.path);
        await transfer(request, file, entry, checkpoint, staging.dir);
      }
      update(entry, album);
    }
    options.verifyPhase();
    for (const { file, entry, album } of items) {
      await checkpoint();
      if (entry.state === "saved" || entry.state === "reused") {
        await folder(root, album.path);
        const checked = await verify(entry.path, file);
        entry.sha256 = checked?.sha256;
        entry.verified = checked?.verified ?? false;
        if (!entry.sha256) {
          entry.state = "failed";
        }
      }
    }
    return items.map((item) => item.entry);
  } finally {
    await staging.cleanup();
  }
}
