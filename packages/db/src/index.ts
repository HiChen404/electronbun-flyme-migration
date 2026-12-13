import { Database } from "bun:sqlite";
import { chmodSync } from "node:fs";
import { env } from "@flyme-archive/env/server";
import { drizzle } from "drizzle-orm/bun-sqlite";

import * as schema from "./schema";

// The database contains migration history and the remembered session cookies.
// Keep it private even on systems with a permissive umask.
process.umask(0o077);

export * from "./archive";
export * from "./schema";
export * from "./session";

/**
 * bun:sqlite 只接受路径（不带 file: 前缀）。
 * DATABASE_URL 形如 file:/abs/path/app.db 或 /abs/path/app.db。
 */
function resolveDbPath(url: string): string {
  return url.startsWith("file:") ? url.slice("file:".length) : url;
}

export function createDb() {
  const path = resolveDbPath(env.DATABASE_URL);
  const sqlite = new Database(path);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  if (path !== ":memory:") {
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        chmodSync(path + suffix, 0o600);
      } catch {
        // Windows may not support POSIX modes; the per-user app directory
        // still limits access to the current account.
      }
    }
  }

  return drizzle(sqlite, { schema });
}

export const db = createDb();
