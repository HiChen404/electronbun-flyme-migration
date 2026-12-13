import { expect, test } from "bun:test";
import {
  lstat,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scan } from "./client";
import {
  exportFiles,
  folder,
  identity,
  type TransferOptions,
} from "./transfer";

const md5OfXyz = "d16fb36f0911f878998c136191af705e";

test("downloads, verifies and reuses a new file", async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "archive-")));
  const file = {
    dirId: 1,
    fileName: "new.jpg",
    id: 7,
    isVideo: false,
    md5: md5OfXyz,
    size: 3,
    url: "image",
    userId: 1,
  };
  const dirs = [{ dirName: "Camera", fileNum: 1, id: 1, userId: 1 }];
  const originalFetch = globalThis.fetch;
  let downloads = 0;
  try {
    const library = await scan(
      (command) => {
        const { kind, id } = command as { kind: string; id: number };
        if (kind === "group") {
          return Promise.resolve({ count: 1, years: [1] });
        }
        const rows = kind === "dir" ? dirs : id === 1 ? [file] : [];
        return Promise.resolve({ count: rows.length, end: 1, rows });
      },
      () => undefined
    );
    const options: TransferOptions = {
      albums: library.albums,
      checkpoint: () => Promise.resolve(),
      copies: new Set<string>(),
      previous: new Map<string, string>(),
      request: (command) => {
        if ("key" in command) {
          return Promise.resolve("https://bucket.aliyuncs.com/new.jpg");
        }
        return Promise.reject(new Error("unexpected request"));
      },
      root,
      update: () => undefined,
      verifyPhase: () => undefined,
    };
    globalThis.fetch = (() => {
      downloads += 1;
      return Promise.resolve(new Response("xyz"));
    }) as unknown as typeof fetch;

    const first = await exportFiles(options);
    expect(first[0]?.state).toBe("saved");
    expect(first[0]?.verified).toBe(true);
    expect(first[0]?.sha256).toHaveLength(64);
    expect(await readFile(join(root, "Camera", "new.jpg"), "utf8")).toBe("xyz");

    const second = await exportFiles(options);
    expect(second[0]?.state).toBe("reused");
    expect(second[0]?.verified).toBe(true);
    expect(downloads).toBe(1);
    expect(
      await lstat(join(root, ".flyme-archive-tmp")).catch(() => null)
    ).toBeNull();
  } finally {
    globalThis.fetch = originalFetch;
    await rm(root, { force: true, recursive: true });
  }
});

test("downloads a file without a checksum but marks it unverified", async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "archive-")));
  const file = {
    dirId: 1,
    fileName: "unknown.bin",
    id: 9,
    isVideo: false,
    size: 3,
    url: "image",
    userId: 1,
  };
  const dirs = [{ dirName: "Camera", fileNum: 1, id: 1, userId: 1 }];
  const originalFetch = globalThis.fetch;
  try {
    const library = await scan(
      (command) => {
        const { kind } = command as { kind: string };
        if (kind === "group") {
          return Promise.resolve({ count: 1, years: [1] });
        }
        const rows = kind === "dir" ? dirs : [file];
        return Promise.resolve({ count: rows.length, end: 1, rows });
      },
      () => undefined
    );
    globalThis.fetch = (() =>
      Promise.resolve(new Response("xyz"))) as unknown as typeof fetch;
    const [entry] = await exportFiles({
      albums: library.albums,
      checkpoint: () => Promise.resolve(),
      copies: new Set<string>(),
      previous: new Map<string, string>(),
      request: () => Promise.resolve("https://bucket.aliyuncs.com/unknown.bin"),
      root,
      update: () => undefined,
      verifyPhase: () => undefined,
    });
    expect(entry?.state).toBe("saved");
    expect(entry?.sha256).toHaveLength(64);
    expect(entry?.verified).toBe(false);
    expect(await readFile(join(root, "Camera", "unknown.bin"), "utf8")).toBe(
      "xyz"
    );
  } finally {
    globalThis.fetch = originalFetch;
    await rm(root, { force: true, recursive: true });
  }
});

test("rejects a download URL outside the Flyme OSS host", async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "archive-")));
  const file = {
    dirId: 1,
    fileName: "bad.jpg",
    id: 8,
    isVideo: false,
    md5: md5OfXyz,
    size: 3,
    url: "image",
    userId: 1,
  };
  const dirs = [{ dirName: "Camera", fileNum: 1, id: 1, userId: 1 }];
  const originalFetch = globalThis.fetch;
  let downloads = 0;
  try {
    const library = await scan(
      (command) => {
        const { kind } = command as { kind: string };
        if (kind === "group") {
          return Promise.resolve({ count: 1, years: [1] });
        }
        const rows = kind === "dir" ? dirs : [file];
        return Promise.resolve({ count: rows.length, end: 1, rows });
      },
      () => undefined
    );
    globalThis.fetch = (() => {
      downloads += 1;
      return Promise.resolve(new Response("xyz"));
    }) as unknown as typeof fetch;
    const [entry] = await exportFiles({
      albums: library.albums,
      checkpoint: () => Promise.resolve(),
      copies: new Set<string>(),
      previous: new Map<string, string>(),
      request: () => Promise.resolve("https://example.com/bad.jpg"),
      root,
      update: () => undefined,
      verifyPhase: () => undefined,
    });
    expect(entry?.state).toBe("failed");
    expect(entry?.error).toBe("下载地址异常");
    expect(downloads).toBe(0);
    expect(
      await lstat(join(root, "Camera", "bad.jpg")).catch(() => null)
    ).toBeNull();
  } finally {
    globalThis.fetch = originalFetch;
    await rm(root, { force: true, recursive: true });
  }
});

test("preserves nested albums and reuses verified copies without overwriting", async () => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "archive-")));
  const file = {
    dirId: 2,
    fileName: "x.jpg",
    id: 9,
    isVideo: false,
    md5: "900150983cd24fb0d6963f7d28e17f72",
    size: 3,
    url: "image",
    userId: 1,
  };
  const dirs = [
    { dirName: "A", fileNum: 0, id: 1, userId: 1 },
    { dirName: "B", fileNum: 1, id: 2, parentId: 1, userId: 1 },
  ];
  try {
    const library = await scan(
      (cmd) => {
        const { kind, id } = cmd as { kind: string; id: number };
        if (kind === "group") {
          return Promise.resolve({ count: 1, years: [1] });
        }
        const rows = kind === "dir" ? dirs : id === 2 ? [file] : [];
        return Promise.resolve({ count: rows.length, end: 1, rows });
      },
      () => undefined
    );
    const path = await folder(root, ["A", "B"]);
    const original = join(path, "x.jpg");
    await writeFile(original, "xyz");
    const previous = new Map<string, string>();
    const options = {
      albums: library.albums,
      checkpoint: () => Promise.resolve(),
      copies: new Set<string>(),
      previous,
      request: () => Promise.reject(new Error("unexpected network")),
      root,
      update: () => undefined,
      verifyPhase: () => undefined,
    };
    expect((await exportFiles(options))[0]?.state).toBe("conflict");
    await writeFile(join(path, "x (2).jpg"), "abc");
    previous.set(identity(file), "x (2).jpg");
    const reused = await exportFiles(options);
    expect(reused[0]?.state).toBe("reused");
    expect(reused[0]?.verified).toBe(true);
    expect(await readFile(original, "utf8")).toBe("xyz");
    await symlink(path, join(root, "alias"));
    await expect(folder(root, ["alias"])).rejects.toThrow();
    await expect(folder(root, [".."])).rejects.toThrow();
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
