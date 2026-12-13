import { expect, test } from "bun:test";

import { scan } from "./client";

const file = (id: number, dirId: number, fileName: string) => ({
  dirId,
  fileName,
  id,
  isVideo: false,
  md5: "900150983cd24fb0d6963f7d28e17f72",
  size: 3,
  url: "image",
  userId: 1,
});

test("reads nested albums page by page and checks the timeline total", async () => {
  const dirs = [
    { dirName: "Camera", fileNum: 2, id: 1, userId: 1 },
    { dirName: "Trip", fileNum: 1, id: 2, parentId: 1, userId: 1 },
  ];
  const files: Record<number, ReturnType<typeof file>[]> = {
    1: [file(11, 1, "a.jpg"), file(12, 1, "b.jpg")],
    2: [file(21, 2, "c.jpg")],
  };
  const library = await scan(
    (command) => {
      const { kind, offset, id } = command as {
        kind: string;
        offset?: number;
        id?: number;
      };
      if (kind === "group") {
        return Promise.resolve({ count: 3, years: [2, 1] });
      }
      if (kind === "dir") {
        return Promise.resolve({ count: dirs.length, end: 1, rows: dirs });
      }
      const list = files[id ?? 0] ?? [];
      const start = offset ?? 0;
      const rows = list.slice(start, start + 1);
      return Promise.resolve({
        count: list.length,
        end: start + rows.length >= list.length ? 1 : 0,
        rows,
      });
    },
    () => undefined
  );

  expect(library.count).toBe(3);
  expect(library.unique).toBe(3);
  expect(library.timeline).toBe(3);
  expect(library.consistent).toBe(true);
  expect(library.albums[1]?.path).toEqual(["Camera", "Trip"]);
});

test("rejects a repeated page instead of silently dropping files", async () => {
  const dirs = [{ dirName: "Camera", fileNum: 2, id: 1, userId: 1 }];
  const row = file(11, 1, "a.jpg");

  await expect(
    scan(
      (command) => {
        const { kind } = command as { kind: string };
        if (kind === "group") {
          return Promise.resolve({ count: 2, years: [2] });
        }
        if (kind === "dir") {
          return Promise.resolve({ count: 1, end: 1, rows: dirs });
        }
        return Promise.resolve({ count: 2, end: 0, rows: [row] });
      },
      () => undefined
    )
  ).rejects.toThrow("发现重复分页");
});

test("reports a mismatch between the timeline and album totals", async () => {
  const dirs = [{ dirName: "Camera", fileNum: 1, id: 1, userId: 1 }];
  const library = await scan(
    (command) => {
      const { kind } = command as { kind: string };
      if (kind === "group") {
        return Promise.resolve({ count: 2, years: [2] });
      }
      if (kind === "dir") {
        return Promise.resolve({ count: 1, end: 1, rows: dirs });
      }
      return Promise.resolve({
        count: 1,
        end: 1,
        rows: [file(11, 1, "a.jpg")],
      });
    },
    () => undefined
  );

  expect(library.count).toBe(1);
  expect(library.consistent).toBe(false);
});
