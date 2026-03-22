# JSON Studio 代码库架构速览（面向 Agent / 维护者）

> 本文只基于仓库现有文件总结：`package.json`、`README.md`、`vite.config.mts`、`tsconfig.json`、`.eslintrc.js`、`.prettierrc.js`、`.env`、`.github/workflows/*.yaml` 以及部分 `src/` 入口与核心组件。

## 1) Project Overview

JSON Studio 是一个“基于 JSON Schema 的 JSON 编辑器”前端应用（`package.json:7`、`README.md:1`），核心能力包括 JSON 下载/上传、格式化（minify/prettify/fix）以及 JSON Schema 校验（`README.md:9`）。

### 技术栈与运行形态

- 前端框架：React 18（`package.json:44`）
- 构建工具：Vite 5（`package.json:48`，`vite.config.mts:1`）
- UI：Fluent UI（`package.json:36`，并在入口初始化图标 `src/index.tsx:19`）
- 编辑器：Monaco Editor（`package.json:37`、`package.json:42`；核心实现见 `src/components/json-editor/json-editor.tsx:4`）
- Schema/JSON 处理：
  - `dirty-json` 用于尝试修复非严格 JSON（`package.json:41`，`src/components/json-editor/json-editor.tsx:5`）
  - Ajv 依赖已引入（`package.json:39`），但本文未读取到直接调用位置

### 关键执行路径（从启动到交互）

- HTML 入口：`index.html:40` 通过 `<script type="module" src="/src/index.tsx">` 启动。
- React 入口：`src/index.tsx:10` 渲染 `<App />`。
- 页面布局与双编辑器模式：`src/App.tsx:62` 组合 `AppBar`、`CommandBar`、以及两个 `JSONEditor`（Schema 编辑器可开关）。
- Schema 驱动校验：当提供 `schemaValue` 时，`JSONEditor` 通过 `monaco.languages.json.jsonDefaults.setDiagnosticsOptions` 注入 JSON Schema（`src/components/json-editor/json-editor.tsx:78`）。
- 校验错误展示：Monaco `onValidate` marker 被转换为字符串列表并渲染到 `ErrorMessageBar`（`src/components/json-editor/json-editor.tsx:143`、`src/components/json-editor/json-editor.tsx:241`）。

## 2) Build & Commands

以 `package.json:scripts` 为准：

- 安装依赖：`yarn`（`README.md:27`）
- 本地开发：`yarn start`（实际执行 `vite`，`package.json:53`；默认打开浏览器、端口 3000：`vite.config.mts:13`）
- 构建：`yarn build`（`tsc && vite build`，`package.json:54`）
- 预览构建产物：`yarn preview`（`vite preview`，`package.json:59`）
- 代码格式化：`yarn format`（`prettier --write src/**/*.ts{,x}`，`package.json:60`）
- Lint：`yarn lint`（`tsc --noEmit && eslint src/**/*.ts{,x}`，`package.json:61`）

### Git hooks（提交/推送门禁）

- `pre-commit` / `pre-push`：`lint-staged && yarn test`（`package.json:64`）
- `lint-staged`：
  - `*.{js,ts,tsx}` 走 `yarn lint --fix`（`package.json:70`）
  - `*.{json,md,html}` 走 `prettier --write`（`package.json:74`）

### CI/CD（GitHub Actions → Vercel CLI）

- 生产部署：推送到 `main` 触发（`.github/workflows/deploy.yaml:5`），使用 `vercel pull/build/deploy`（`.github/workflows/deploy.yaml:16`）
- 预览部署：非 `main` 分支 push 触发（`.github/workflows/preview.yaml:5`）
- 需要的 Secrets（工作流中引用）：`VERCEL_ORG_ID`、`VERCEL_PROJECT_ID`、`VERCEL_TOKEN`（`.github/workflows/deploy.yaml:2`）

## 3) Code Style

### TypeScript

- `strict: true`（`tsconfig.json:9`），并启用 `forceConsistentCasingInFileNames`（`tsconfig.json:10`）
- JSX 运行时：`react-jsx`（`tsconfig.json:17`）

### ESLint

- 基础规则集：`airbnb-typescript-prettier`（`.eslintrc.js:2`）
- import 顺序：按 `builtin/external/internal` 分组并字母序，`react` 置顶（`.eslintrc.js:30`）
- 允许具名导出风格：关闭 `import/prefer-default-export`（`.eslintrc.js:11`），注释表明更偏好 named export（`.eslintrc.js:9`）
- 测试文件允许 devDependencies：`**/*.test.*` / `**/*.spec.*`（`.eslintrc.js:15`）

### Prettier

- `printWidth: 100`、`singleQuote: false`（`.prettierrc.js:2`）

### 代码组织（基于现有结构）

- 入口与全局样式：`src/index.tsx` + `src/index.css`
- 复用组件：`src/components/*` 目录按组件分包，并常见用 `index.ts` 做 re-export（例如 `src/components/json-editor/index.ts`）
- Hooks：`src/hooks/*`（例如 `src/hooks/use-toggle.tsx`）

## 4) Testing

### 框架与环境

- Jest 29 + ts-jest（`package.json:104`、`package.json:107`），测试环境为 `jest-environment-jsdom`（`package.json:26`）
- Testing Library：`@testing-library/react` 等（`package.json:85`）

### 运行方式

- 全量：`yarn test`（`package.json:55`）
- 监视：`yarn test:watch`（`package.json:56`）
- 覆盖率：`yarn test:coverage`（`package.json:57`）
- 调试：`yarn test:debug`（`package.json:58`）

### 测试文件分布与命名

- 以 `*.test.ts` / `*.test.tsx` 为主（例如 `src/hooks/__test__/use-toggle.test.ts:1`；`src/components/json-editor/utils/__tests__/json-string.test.ts:1`）

### 已知限制（Monaco 相关）

`README.md:33` 记录了 Monaco 初始化依赖外部脚本加载导致 Jest 中可能卡在 “Loading...” 的问题，并给出相关 issue 链接。

### Jest 配置要点

- 配置内置在 `package.json:24` 的 `jest` 字段
- `moduleNameMapper` 对静态资源与样式做了映射（`package.json:27`），其中引用了 `__mocks__/fileMock.js` 与 `__mocks__/styleMock.js`（路径以配置为准）

## 5) Security

### 数据边界（从代码可见的行为）

- JSON 上传：通过浏览器 `FileReader.readAsText` 读取文件内容（`src/components/json-editor/json-editor.tsx:161`），数据在前端内存中处理。
- JSON 下载：通过 `Blob` + `URL.createObjectURL` 生成下载链接（`src/components/json-editor/utils/file.tsx:12`）。
- JSON 修复：使用 `dirty-json.parse` 尝试解析并再格式化输出（`src/components/json-editor/json-editor.tsx:183`）。

### CI/CD Secret 管理

Vercel 部署工作流依赖 GitHub Secrets（`.github/workflows/deploy.yaml:3`）。不要将 `VERCEL_TOKEN` 等写入仓库文件或提交到日志。

## 6) Configuration

### 本地环境变量

- `.env` 当前包含：`SKIP_PREFLIGHT_CHECK=true`（`.env:1`）。

### Vite 配置

- 开发服务器：默认 `port: 3000` 且启动时自动打开浏览器（`vite.config.mts:13`）
- 构建目标：由 `browserslist-to-esbuild` 生成（`vite.config.mts:10`）

### 路径/模块解析

- 使用 `vite-tsconfig-paths` 插件（`vite.config.mts:3`），其行为取决于 `tsconfig.json` 中的路径配置（本文未读取到 `paths` 字段）

## 规则文件（Cursor/Copilot/Trae）

本次扫描未发现以下规则文件/目录：

- `.cursor/rules/`
- `.github/copilot-instructions.md`
- `.trae/rules/`

