import { chmodSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { BrowserWindow, PATHS, Updater, Utils } from "electrobun/main";

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

const appKey = crypto.randomUUID();
const API_HOST = "127.0.0.1";
// 起始端口选大端口，避开开发服务密集区（3000-9999）与系统临时端口池（macOS 49152+）。
const API_START_PORT = 41_887;
const API_PORT_PROBE_LIMIT = 20;
const SERVER_START_TIMEOUT_MS = 15_000;

async function getMainViewUrl(): Promise<string> {
  const channel = await Updater.localInfo.channel();
  if (channel === "dev") {
    try {
      await fetch(DEV_SERVER_URL, { method: "HEAD" });
      console.log(`HMR enabled: Using web dev server at ${DEV_SERVER_URL}`);
      return DEV_SERVER_URL;
    } catch {
      console.log("Web dev server not running. Run dev:hmr for live reload.");
    }
  }

  return "views://mainview/index.html";
}

type PortProbe = "free" | "occupied";

async function isReady(port: number) {
  try {
    const res = await fetch(`http://${API_HOST}:${port}/api/flyme/health`, {
      signal: AbortSignal.timeout(800),
    });
    return res.ok && (await res.text()) === "flyme-archive-v2";
  } catch {
    return false;
  }
}

/**
 * 每个应用实例都生成独立的调用凭据，因此不复用已在运行的实例。
 * 这里只判断端口是否空闲；健康检查也必须走专用路径，避免把旧应用误当成新后端。
 */
async function probePort(port: number): Promise<PortProbe> {
  try {
    const res = await fetch(`http://${API_HOST}:${port}/api/flyme/health`, {
      signal: AbortSignal.timeout(800),
    });
    await res.body?.cancel();
    return "occupied";
  } catch {
    return "free";
  }
}

/**
 * 打包环境下拉起随 app 一起分发的后端二进制，或复用已在运行的同款实例。
 * 数据库放在 userData（可写），启动时自动执行 migrations。
 * 端口从起始端口向上探测空闲端口，避免冲突。
 * 返回实际使用的 baseUrl 与子进程引用（复用时无子进程）。
 */
async function startBackendServer() {
  const serverDir = join(PATHS.RESOURCES_FOLDER, "app", "resources", "server");
  const serverBin = join(serverDir, "server");
  mkdirSync(Utils.paths.userData, { recursive: true });
  const dbPath = join(Utils.paths.userData, "app.db");
  const migrationsDir = join(serverDir, "migrations");
  const uninstaller = join(
    Utils.paths.userData,
    process.platform === "win32" ? "uninstall.exe" : "uninstall"
  );

  let port = API_START_PORT;
  for (; port < API_START_PORT + API_PORT_PROBE_LIMIT; port += 1) {
    const state = await probePort(port);

    if (state === "free") {
      break;
    }
  }
  if (port === API_START_PORT + API_PORT_PROBE_LIMIT) {
    throw new Error("没有可用的本地端口");
  }

  // build.copy 复制进 bundle 的文件可能丢失可执行位
  chmodSync(serverBin, 0o755);
  chmodSync(join(serverDir, "flyme-webkit"), 0o755);

  console.log(`[main] starting backend on port ${port}`);
  const child = Bun.spawn([serverBin], {
    env: {
      ...process.env,
      CORS_ORIGIN: DEV_SERVER_URL,
      DATABASE_URL: `file:${dbPath}`,
      FLYME_APP_KEY: appKey,
      FLYME_CACHE_DIR: Utils.paths.userCache,
      FLYME_UNINSTALLER: uninstaller,
      FLYME_WORKER_DIR: serverDir,
      MIGRATIONS_DIR: migrationsDir,
      NODE_ENV: "production",
      PORT: String(port),
    },
    stderr: "inherit",
    stdout: "inherit",
  });

  const baseUrl = `http://${API_HOST}:${port}`;

  // 轮询健康检查，等后端就绪后再开窗口
  const deadline = Date.now() + SERVER_START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isReady(port)) {
      console.log("[main] backend is ready");
      return { baseUrl, child };
    }
    await Bun.sleep(250);
  }

  child.kill();
  throw new Error(
    `Backend server failed to start within ${SERVER_START_TIMEOUT_MS}ms`
  );
}

const url = await getMainViewUrl();

let backendChild: ReturnType<typeof Bun.spawn> | undefined;
let apiBaseUrl: string | undefined;
if (url.startsWith("views://")) {
  const backend = await startBackendServer();
  backendChild = backend.child;
  apiBaseUrl = backend.baseUrl;
}

// 打包态通过 preload 把动态端口注入前端页面，供 API 调用使用
const preload = url.startsWith("views://")
  ? `history.replaceState(null, "", "/"); globalThis.__FLYME_KEY__ = ${JSON.stringify(appKey)}; globalThis.__API_BASE_URL__ = ${JSON.stringify(apiBaseUrl)};`
  : undefined;

new BrowserWindow({
  frame: {
    height: 820,
    width: 1280,
    x: 120,
    y: 120,
  },
  preload,
  title: "Flyme 相册迁移",
  url,
});

// app 退出时清理后端子进程，避免残留
process.on("exit", () => {
  backendChild?.kill();
});
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    backendChild?.kill();
    process.exit(0);
  });
}

console.log("Electrobun desktop shell started.");
