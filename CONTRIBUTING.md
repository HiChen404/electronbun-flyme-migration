# 贡献指南

优先保证三件事：不丢用户文件、不泄露登录信息、结果可核对。

## 开始之前

- macOS 13+、Bun 1.4.5、Xcode Command Line Tools
- 单元测试不需要真实账号
- 不要在 Issue、PR、测试夹具或截图里放真实 Cookie、token、相册链接或照片

## 本地流程

```sh
bun install
bun run verify
```

`verify` 会依次运行格式检查、类型检查和单元测试，提交前必须通过。界面用 `bun run dev`，桌面窗口用 `bun run dev:desktop`。

## 代码约定

- 类型从实现和 Zod schema 推断，不重复声明
- React 只在同步外部系统时用 `useEffect`，优先派生状态
- 颜色、圆角、间距走 `apps/web/src/index.css` 的语义变量，改界面前先读 [设计系统](docs/design/DESIGN.md)
- 图表用 Recharts，图标只从 `apps/web/src/components/icons.ts` 取
- 写文件保持「临时文件 → 校验 → 不覆盖提交」，新增路径要处理穿越、符号链接和同名冲突
- 错误信息面向普通用户，不暴露堆栈和临时链接
- 不引入遥测、自动上传或后台同步

## 修改 Flyme 适配层

- `apps/server/native/album.js`：网页内使用的接口和字段
- `apps/server/native/main.swift`：隔离 WebKit 会话、Cookie 注入和目录选择
- `apps/server/src/flyme/client.ts`：分页、数量核对和字段校验

字段变化时补测试，或在校验层给出明确的用户错误，不要静默跳过文件。

## Pull Request

说明用户可见的变化、风险和验证方式。涉及文件系统或登录的改动，写清楚失败时如何保护本地文件和凭据。大的交互或架构调整请先开 Issue。
