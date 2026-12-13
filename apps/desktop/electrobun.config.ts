import type { ElectrobunConfig } from "electrobun";

const webBuildDir = "../web/dist";
const serverBinDir = "../server/server";
const migrationsDir = "../../packages/db/src/migrations";

export default {
  app: {
    identifier: "app.flymearchive.desktop",
    name: "Flyme Archive",
    version: "0.2.0",
  },
  build: {
    copy: {
      "../server/native/album.js": "resources/server/album.js",
      "../server/native/flyme-webkit": "resources/server/flyme-webkit",
      [webBuildDir]: "views/mainview",
      // 后端单文件二进制 + 数据库迁移，运行时由主进程 spawn（path: Resources/app/resources/server/）
      [serverBinDir]: "resources/server/server",
      [migrationsDir]: "resources/server/migrations",
    },
    cottontail: {
      entrypoint: "src/bun/index.ts",
    },
    // 不打包 CEF：用系统 WebView（macOS WKWebView 等），显著减小安装体积。
    // 默认即 bundleCEF: false + defaultRenderer: "native"。
    mac: {
      icons: "assets/icon.iconset",
    },
    mainProcess: "cottontail",
    watchIgnore: [`${webBuildDir}/**`],
  },
  runtime: {
    exitOnLastWindowClosed: true,
  },
} satisfies ElectrobunConfig;
