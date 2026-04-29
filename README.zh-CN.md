# Notion Importer

一个用于在 Obsidian 中浏览 Notion 页面与数据库，并将选中页面导入为 Markdown 的插件。

English version: [README.md](./README.md)

## 1. 插件名称与简介

Notion Importer 适合将 Notion 作为内容来源、将 Obsidian 作为本地 Markdown 知识库来使用的场景。

核心工作流：

- 使用 Notion Integration Token 连接 Notion
- 添加一个或多个 Notion 页面或数据库作为侧边栏数据源
- 在 Obsidian 自定义侧边栏中浏览内容
- 导入前预览页面转换后的 Markdown
- 将页面导入到仓库中
- 之后通过 frontmatter 里的 `notion_id` 对同一页面进行同步

如果导入的是数据库下的页面，插件还会额外创建：

- 位于导入根目录的 `.base` 文件
- 位于 `Notion/source/<数据库名>/` 的独立目录

导入后的文件会包含类似这样的 frontmatter：

```yaml
---
notion_id: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
notion_url: https://www.notion.so/...
synced_at: 2026-04-21T12:34:56.000Z
---
```

## 2. 安装方式

### 环境要求

- Obsidian `>= 0.15.0`
- 一个可用的 Notion Integration Token
- 目标 Notion 页面或数据库需要共享给该 Integration

### 通过 Obsidian 社区插件安装

如果该插件已经发布到 Obsidian 社区插件市场，可按以下步骤安装：

1. 打开 **设置 → 第三方插件**
2. 关闭 **受限模式**
3. 搜索 `Notion Importer`
4. 安装并启用插件

### 手动安装

适用于本地开发或未上架时的手动安装：

1. 运行 `pnpm install`
2. 运行 `pnpm build`
3. 将 `main.js`、`manifest.json`、`styles.css` 复制到：
   `.obsidian/plugins/obsidian-notion-importer/`
4. 打开 **设置 → 第三方插件**
5. 如有需要，关闭 **受限模式**
6. 启用 **Notion Importer**

## 3. 功能说明

- **Notion 连接验证**
  在设置页填写 API Key，并可直接点击 `Verify` 验证连接。
- **数据源管理**
  支持搜索并添加 Notion 页面或数据库作为侧边栏数据源。
- **侧边栏浏览**
  在 Obsidian 中打开专属侧边栏浏览已配置的数据源。
- **Markdown 预览**
  导入前可先查看当前页面转换后的 Markdown 结果。
- **页面导入**
  将 Notion 页面导入到指定目录，保存为 Markdown。
- **页面同步**
  根据 frontmatter 中的 `notion_id` 找到已导入文件并原地更新。
- **数据库感知导入**
  对数据库中的页面自动生成 `.base` 文件，并按数据库分目录存放。
- **请求缓存**
  对侧边栏数据源结果做 5 分钟缓存，减少重复请求。
- **调试日志**
  可选开启调试日志，输出到 Obsidian 开发者控制台。

### 命令与入口

- Ribbon 图标：`Open Notion Sidebar`
- 命令面板：`Open Notion Sidebar`

### 当前支持的 Block 类型

当前 Markdown 转换支持：

- Paragraph
- Heading 1 / 2 / 3
- Bulleted list item
- Numbered list item
- To-do
- Toggle
- Code block
- Quote
- Callout
- Divider
- Image
- Video
- File
- PDF
- Bookmark
- Embed
- Equation
- Child page placeholder
- Table of contents placeholder
- Table

暂不支持的 Notion Block 会被渲染成：

```md
> [unsupported block: block_type]
```

## 4. 配置与设置

打开 **设置 → Notion Importer**，可配置以下项目：

- `Notion API Key`
  你的 Notion Integration Token。界面提供 `Verify` 按钮用于验证连接。
- `Import Folder`
  导入后的 Markdown 保存目录。默认值：`Notion`
- `Enable Logging`
  是否将调试日志输出到 Obsidian 开发者控制台。
- `Notion Sources`
  需要展示在侧边栏中的 Notion 页面和数据库数据源列表。

### 默认行为

- 导入文件保存到配置的导入目录
- 同步时若找到相同 `notion_id`，会直接更新原文件
- 数据库页面会存放到 `source/<数据库名>/` 目录
- 文件名默认取自 Notion 页面标题
- 遇到重名时会自动追加 ID 后缀

## 5. 使用示例

### 示例一：导入单个 Notion 页面

1. 在设置页填入 API Key
2. 添加一个 Notion 页面作为数据源
3. 执行 `Open Notion Sidebar`
4. 在侧边栏中选中页面并预览
5. 点击 `Import`

### 示例二：同步已导入页面

1. 打开侧边栏
2. 打开一个此前已经导入过的页面
3. 点击 `Sync Update`
4. 插件会根据 `notion_id` 更新已有 Markdown 文件

### 示例三：把 Notion 数据库作为内容来源

1. 添加一个 Notion 数据库作为数据源
2. 在侧边栏展开该数据库
3. 导入其中的页面
4. 插件会生成：
   - `<导入目录>/<数据库名>.base`
   - `<导入目录>/source/<数据库名>/页面名_xxxxxxxx.md`

## 6. 开发与贡献指南

### 本地开发

安装依赖：

```bash
pnpm install
```

启动开发构建：

```bash
pnpm dev
```

生产构建：

```bash
pnpm build
```

运行测试：

```bash
pnpm test
```

### 项目结构

```text
src/
  api/          Notion API 客户端与 Obsidian 请求适配层
  components/   Svelte 侧边栏 UI
  converter/    Notion Block 与属性到 Markdown/frontmatter 的转换逻辑
  modals/       Obsidian 弹窗
  tools/        日志工具
  views/        自定义 Obsidian 侧边栏视图
  importer.ts   导入与同步逻辑
  main.ts       插件入口
  settings.ts   插件设置页
```

### 贡献建议

- Bug、功能请求或转换兼容性问题建议先提 Issue
- PR 尽量保持改动聚焦
- 涉及导入、同步、转换逻辑的变更，建议同步补充或更新测试

### 技术栈

- TypeScript
- Svelte
- Rollup
- Jest
- `@notionhq/client`

## 7. 版本更新日志

根据 [versions.json](./versions.json) 当前可确认的版本：

- `1.0.1`
  继续支持 Obsidian `0.15.0`
- `1.0.0`
  首个面向 Obsidian `0.15.0` 的公开版本

后续如果版本迭代增多，建议将详细变更拆分到独立的 `CHANGELOG.md`。

## 8. 许可证

本项目采用 [MIT License](./LICENSE)。

## 9. 致谢与相关资源

- 运行于 [Obsidian](https://obsidian.md/)
- 使用官方 [`@notionhq/client`](https://github.com/makenotion/notion-sdk-js)
- 适合 Notion 作为内容源、Obsidian 作为本地 Markdown 知识库的工作流
