# AGENTS.md

- 商品成片列表使用taskId字符串+taskType明确任务身份，Vue键和操作状态用taskKey，视频操作只用videoTaskId字符串；不根据ID正负号选择接口，不转Number以免精度丢失。前端回归运行node scripts/test-product-film-identity.cjs。

- 本项目为 Vue 3 + TypeScript 前端应用
- 构建工具：Vite 2（`vite@2`，SFC 插件 `@vitejs/plugin-vue@1`）
- 样式：Sass（`sass`）。组件样式用 `<style lang="scss">`，不要用 Less
- 状态管理：Pinia（`src/store`）
- UI 组件库：Ant Design Vue 4

## Project Structure

src/
├── components/     # 通用组件（PascalCase 命名）
├── pages/          # 页面组件
├── hooks/          # 自定义 Hooks
├── composables/    # 组合式函数
├── service/        # HTTP 基础设施与跨页面公共接口
├── store/          # Pinia
├── lib/            # 领域逻辑
├── router/         # 路由
├── types/          # 类型定义
└── constants/      # 常量

页面专用请求放在 `src/pages/<页面>/api/index.ts`，直接使用公共 HTTP 客户端；不同页面分别维护接口参数、作品来源及返回类型。右侧结果列表、历史弹窗和业务样式归属各自页面，不使用参数切换整页业务。只有跨页面通用的组件放在 `src/components`。

## UI 组件默认使用 Ant Design Vue

- 所有新增或修改的 UI 默认优先使用 Ant Design Vue，包括按钮、输入、表单、选择器、弹窗、提示、表格、分页、导航、上传和日期选择等。
- 实现前先检查现有组件、项目封装及公共主题能否满足需求，优先复用，避免直接手写同类控件或引入另一套 UI 库。
- 只有现有组件及组合方式无法满足明确需求时，才自定义组件并说明原因。跨页面通用组件放入公共组件目录。
- 视觉样式优先通过 ConfigProvider、设计变量和公共样式统一维护，业务页面只调整必要布局。
- 颜色跟随所在页面主题。画布使用深色选择框和深色展开菜单，普通浅色页面使用浅色主题，不把白色背景强制应用到全项目。
- 普通下拉选择使用 Select（`a-select` 或 `Select`），不新增原生 `<select>/<option>` 或另一套选择器。选中项高亮加粗，长列表支持滚动。
- 保留原有搜索、多选、禁用、键盘操作、事件和值类型。

## Coding Style

**TypeScript**
- 使用 interface 定义 Props
- Never 使用 any 类型

**样式**
- 组件：`<style lang="scss">` 或 `<style src="./xx.scss" lang="scss">`
- 颜色：页面用 `src/assets/style/tokens.scss` 的 CSS 变量（`--color-*`）；画布 Sass 变量（`$accent-primary` 等）在 `src/pages/canvas/styles/variables.scss`
- `tokens.scss` 含真实 CSS（`:root`、动画、工具类），只由 `src/assets/style/global.scss` `@use` 一次。`main.ts` 引入 `global.scss`
- `variables.scss` 只有 Sass 变量，由 `vite.config.ts` 的 `css.preprocessorOptions.scss.additionalData` 以 `@use "..." as *` 注入每个 scss，业务文件不要再引
- Never `@import`（Dart Sass 将移除）。新代码用 `@use` / `@forward`，`@use` 必须写在文件最前
- Never 把含 CSS 输出的 scss 放进 `additionalData`（会进每个组件并触发 `@import` 警告）
- Never 使用内联样式
- Never 硬编码颜色值

**路径别名**
- `@/` → `src/`

## Build Commands

```bash
npm run dev          # 开发服务器，端口 8001
npm run build        # 生产构建
npm run build:dev    # development 模式构建
npm run lint         # eslint src --fix
npm run prettier     # prettier --write .
```

改 `vite.config.ts` 的 css 配置后需重启 `npm run dev`。

## Sass 与 Vite 2

终端里的两类弃用：

| 警告 | 原因 | 处理 |
|---|---|---|
| `Deprecation Warning [import]` | `additionalData` 或 scss 里使用 `@import` | 变量用 `@use ... as *`；CSS 只在 `global.scss` `@use` 一次 |
| `Deprecation Warning [legacy-js-api]` | Vite 2 固定调用 `sass.render` | `silenceDeprecations: ['legacy-js-api']`。升级 Vite 5+ 后改为 `api: 'modern-compiler'` 并删除该静默项 |

## Never 规则

- Never 修改框架自动生成的目录
- Never 修改 dist/ 构建产物
- Never 在组件内使用 any 类型
- Never 使用内联样式
- Never 在渲染路径中执行耗时操作
- Never 在列表渲染中省略 key
- Never 硬编码敏感信息
- Never 修改 lock 文件
- Never 在 scss 中使用 `@import`
- Never 把 `tokens.scss` / `global.scss` 写入 `additionalData`
