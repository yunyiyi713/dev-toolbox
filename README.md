# DevToolbox

[![CI](https://github.com/yunyiyi713/dev-toolbox/actions/workflows/ci.yml/badge.svg)](https://github.com/yunyiyi713/dev-toolbox/actions/workflows/ci.yml)
[![Online Demo](https://img.shields.io/badge/demo-GitHub%20Pages-2563eb)](https://yunyiyi713.github.io/dev-toolbox/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-10b981)](./package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-f59e0b)](https://opensource.org/licenses/MIT)

> **在线体验**：[https://yunyiyi713.github.io/dev-toolbox/](https://yunyiyi713.github.io/dev-toolbox/)

零运行时依赖、纯本地计算的轻量版开发者在线工具箱（对标 [CorentinTh/it-tools](https://github.com/CorentinTh/it-tools)）。基于原生 HTML / CSS / ES Modules 构建，支持插件化工具扩展、暗黑模式、本地历史记录与响应式布局。

## 功能列表

- **JSON 格式化与校验**：支持 2/4 空格缩进、递归按键名排序、压缩单行、字节/键数/深度统计，以及报错行列定位。
- **Base64 / URL / HTML 编解码**：基于 `TextEncoder`/`TextDecoder` 实现完整 UTF-8（含中文与 emoji）安全编解码与双向交换。
- **Markdown 实时预览**：纯 JS 安全解析器，支持标题、粗体、斜体、删除线、行内代码、代码块、引用块、列表与安全链接（先 HTML 转义并拦截 `javascript:` 协议防 XSS）。
- **密码与 UUID 生成器**：基于 Web Crypto API（`crypto.getRandomValues` 与 `crypto.randomUUID`），消除取模偏差，支持易混淆字符排除与熵值强度评估。
- **时间戳转换**：自动识别 10 位秒级与 13 位毫秒级时间戳，支持本地时间 / ISO 8601 / UTC / 相对时间双向转换。
- **体验特性**：左侧分类导航 + `Ctrl+K` 实时搜索、Hash 路由（`#tool/<id>`）、深浅色主题持久化、最近操作历史抽屉、移动端抽屉菜单。

## 架构设计

```text
dev-toolbox/
├── index.html                  # 语义化页面入口
├── styles/main.css             # CSS 变量主题与响应式布局
├── scripts/dev-server.js       # 零依赖本地静态服务器（防路径穿越）
├── src/
│   ├── app.js                  # 路由、导航、搜索、Toast 与工具挂载
│   ├── core/                   # 纯逻辑模块（零 DOM 依赖，可独立单测）
│   ├── state/                  # 主题与本地历史状态管理
│   └── tools/                  # 插件化工具视图与注册表 registry.js
├── tests/                      # 基于 node:test 的单元测试
└── .github/workflows/          # CI 测试与 GitHub Pages 自动部署
```

### 如何新增一个工具

1. 在 `src/core/` 中编写纯逻辑函数（可选，推荐用于单元测试）。
2. 在 `src/tools/` 新建工具文件，导出包含 `{ id, name, category, description, keywords, render(container, ctx) }` 的对象。
3. 在 `src/tools/registry.js` 的 `tools` 数组中注册即可自动出现在导航与搜索中。

## 本地运行与测试

需要 Node.js >= 20，无需安装任何 npm 依赖：

```bash
# 启动本地开发服务器（默认 http://127.0.0.1:5173/）
npm run dev
# 或直接运行
node scripts/dev-server.js

# 运行单元测试
npm test
# 或直接运行
node --test tests/*.test.js
```

## 部署到 GitHub Pages

1. 在 GitHub 新建空仓库（例如 `dev-toolbox`），将本项目推送到 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment**，将 **Source** 选择为 **GitHub Actions**。
3. 推送后，`.github/workflows/deploy.yml` 会自动发布站点；`.github/workflows/ci.yml` 会在每次 push / PR 时自动运行单元测试。

## License

MIT
