# Flyme Archive

本地优先的 macOS 桌面应用：把 Flyme 云端相册的照片和视频完整备份到本机。

## 结构

```text
apps/desktop    Electrobun 主进程、窗口、端口、卸载器
apps/server     Hono API、Flyme WebKit worker、迁移引擎、SQLite
apps/web        React 界面（TanStack Router + HeroUI v3 + Tailwind CSS v4）
packages/db     Drizzle schema、migrations、报告与会话存储
packages/ui     设计 token、全局样式
```

## 约定

- 改 `apps/web` 的任何界面之前，先读 `docs/design/DESIGN.md`。颜色、圆角、字重、
  间距必须走 `apps/web/src/index.css` 的语义变量，不要在组件里写死。
- 图标只从 `apps/web/src/components/icons.ts` 取，底层是 `@thesvg/ui-react`。
- 图表用 Recharts，进度环用 HeroUI `ProgressCircle`，不要手写 SVG 弧线。
- toast 只用于操作确认；需要说明原因的错误走常驻 Alert，不要重复播报。
- 备份与文件安全逻辑在 `apps/server/src/flyme/`，界面改动不得改变这些行为：
  永不覆盖本地文件、校验通过才落盘、冲突集中处理。
- 界面上的数字必须来自真实状态，不编造统计、进度或缩略图。
- 不自行执行 commit、push 等对外操作。

## 常用命令

```bash
bun run dev          # 启动全部工作区
bun run verify       # 格式 + 类型 + 测试
bun run build:desktop
```
