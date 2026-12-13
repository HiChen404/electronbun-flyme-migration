# Flyme Archive

把 Flyme 云相册的照片和视频备份到本机。只读取云端数据，不会删除、移动或上传你的文件。

> 社区工具，与魅族 / Flyme 官方无关。Flyme 是其权利人的商标。

![Flyme Archive 备份中心](docs/screenshot.png)

## 能做什么

- 应用内完成 Flyme 官网登录，默认保持登录，下次启动自动恢复
- 读取全部相册，核对总数、分页数量和去重后的文件数
- 按云端相册层级和原文件名保存，可以只备份部分相册
- 下载时校验大小和云端 MD5，落盘后记录 SHA-256
- 文件级续传：重复运行只补缺失项，已校验的文件直接复用
- 同名但内容不同的文件不会被覆盖，下载结束后集中处理
- 任务记录和报告保存在本机，可查看明细、补漏、导出 JSON
- 浅色 / 深色 / 跟随系统

联系人和短信尚未支持，界面上标为「待完成」，不会发起任何请求。

## 安装

从 [Releases](../../releases) 下载 macOS（Apple Silicon）安装包。

当前没有代码签名，首次打开需要右键 →「打开」，或到「系统设置 → 隐私与安全性」放行。Intel Mac 和 Windows 尚未支持。

## 使用

1. 打开应用，点击「打开 Flyme 官网登录」，在独立窗口中完成登录
2. 登录成功后自动读取云端相册
3. 选择相册和保存位置，开始下载
4. 结束后在结果页处理同名冲突
5. 随时可以在「任务记录」和「备份报告」查看历史

保存时保持云端的相册层级和原文件名：

```text
你选择的目录/
├── 相机/IMG_0001.jpg
└── 旅行/杭州/西湖.jpg
```

官网登录不可用时，登录页提供了手动粘贴 Cookie 的进阶入口。

## 数据与隐私

- 登录信息只在本机；勾选保持登录时写入 SQLite，文件权限 `0600`
- 临时文件放在应用缓存或目标根目录的 `.flyme-archive-tmp`，任务结束删除
- 没有账号系统、遥测和第三方统计
- 对云端的操作只有读取

完整说明见 [隐私说明](PRIVACY.md)。

## 卸载

使用安装的卸载器并选择「App and Data」，或在「设置 → 数据与存储」里先「清除所有本地数据」再删除应用。直接拖进废纸篓不会删除数据库和登录信息。

## 开发

需要 macOS 13+、[Bun](https://bun.sh/) 1.4.5、Xcode Command Line Tools。

```sh
bun install
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env

bun run dev           # Vite + 本机后端
bun run dev:desktop   # Electrobun 桌面窗口
bun run verify        # 格式检查 + 类型检查 + 单元测试
```

界面规范见 [设计系统](docs/design/DESIGN.md)，开发约定见 [贡献指南](CONTRIBUTING.md)。

## 构建与发布

```sh
bun run build:desktop
```

产物在 `apps/desktop/artifacts/`：DMG、更新包和更新清单。推送 `v*` 标签时，GitHub Actions 会执行同样的构建并创建 Release。

发布前把版本号同步到 `package.json`、`apps/desktop/electrobun.config.ts` 和 `apps/web/src/app-config.ts`，CI 会校验三者与标签一致。

## 已知限制

- 仅支持 macOS（Apple Silicon），Windows 的 WebView2 客户端尚未实现
- 安装包未签名、未公证
- 联系人、短信只有界面占位
- 续传是文件级的，单个文件内部不按字节续传
- 依赖 Flyme 网页结构，官网改版后可能需要更新适配层

## 贡献与许可

欢迎 Issue 和 PR，请先阅读 [贡献指南](CONTRIBUTING.md)。不要在 Issue 中粘贴 Cookie、token、真实相册链接或带个人路径的完整日志。

代码使用 [MIT](LICENSE)。第三方署名见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)，安全问题见 [SECURITY.md](SECURITY.md)。
