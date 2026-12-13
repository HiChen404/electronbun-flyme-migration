import { resolve } from "node:path";
import { db } from "@flyme-archive/db";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import app from "./index";

const port = Number(process.env.PORT ?? 8787);

// 启动前应用数据库迁移（幂等：drizzle 通过 __drizzle_migrations 表跟踪已执行的迁移）。
// 打包后由主进程通过 MIGRATIONS_DIR 传入绝对路径。
migrate(db, {
  migrationsFolder:
    process.env.MIGRATIONS_DIR?.trim() ||
    resolve(import.meta.dir, "../../../packages/db/src/migrations"),
});

const server = Bun.serve({
  fetch: app.fetch,
  hostname: "127.0.0.1",
  port,
});

// The desktop shell owns this process. If it exits without sending SIGTERM,
// macOS reparents us to launchd; stop instead of leaving an invisible server.
const parentPid = process.ppid;
const parentWatch = setInterval(() => {
  if (process.ppid !== parentPid) {
    process.exit(0);
  }
}, 2000);
parentWatch.unref();

console.log(`[server] listening on http://${server.hostname}:${server.port}`);
