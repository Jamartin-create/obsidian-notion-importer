# Notion Importer

一个用于在 Obsidian 中浏览 Notion 内容，并将选中的页面导入为 Markdown 的插件。

## 功能

- 使用 Notion Integration Token 连接 Notion
- 搜索并添加 Notion 页面或数据库作为侧边栏数据源
- 在 Obsidian 侧边栏中浏览数据源内容
- 将 Notion 页面导入到 Obsidian 仓库中，保存为 Markdown
- 通过 frontmatter 中的 `notion_id` 对已导入页面进行同步
- 对侧边栏数据源结果做 5 分钟缓存，减少重复 API 请求
- 可选开启调试日志，输出到 Obsidian 开发者控制台

## 工作方式

导入后的笔记会保存到配置的目录中，默认目录为 `Notion/`。

每个导入文件都会包含如下 frontmatter：

```yaml
---
notion_id: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
notion_url: https://www.notion.so/...
synced_at: 2026-04-21T12:34:56.000Z
---
```

当你再次同步某个页面时，插件会在导入目录中查找包含相同 `notion_id` 的 Markdown 文件，并直接更新该文件内容。

## 当前支持的 Block 类型

当前 Markdown 转换器支持以下 Notion Block：

- Paragraph
- Heading 1 / 2 / 3
- Bulleted list item
- Numbered list item
- To-do
- Code block
- Quote
- Divider
- Image

暂不支持的 Notion Block 会被渲染成一个 Markdown 引用占位：

```md
> [unsupported block: block_type]
```

## 环境要求

- Obsidian `>= 0.15.0`
- 一个可用的 Notion Integration Token
- 需要将目标 Notion 页面或数据库共享给该 Integration

## 配置步骤

### 1. 创建 Notion Integration

1. 打开 Notion integrations 页面。
2. 创建一个 internal integration。
3. 复制 integration token，通常以 `secret_` 开头。
4. 将你要导入的页面或数据库共享给这个 integration。

### 2. 在 Obsidian 中安装插件

如果是本地开发或手动安装，可以按下面步骤操作：

1. 先构建插件。
2. 将 `main.js`、`manifest.json` 和 `styles.css` 复制到：
   `.obsidian/plugins/obsidian-notion-importer/`
3. 在 Obsidian 社区插件中启用 **Notion Importer**。

### 3. 配置插件

打开 **Settings -> Notion Importer**，配置以下内容：

- `Notion API Key`：你的 Notion integration token
- `Import Folder`：导入后的 Markdown 文件保存目录
- `Enable Logging`：是否在开发者控制台输出调试日志
- `Notion Sources`：展示在侧边栏中的页面和数据库数据源

填写 API Key 后，可以点击 `Verify` 按钮验证连接是否正常。

## 使用方式

1. 通过左侧 Ribbon 图标或命令面板中的 `Open Notion Sidebar` 打开侧边栏。
2. 在插件设置中添加一个或多个 Notion 数据源。
3. 在侧边栏中浏览页面内容。
4. 将页面导入到仓库，或对已导入页面执行同步。

## 开发

### 安装依赖

```bash
pnpm install
```

### 启动开发构建

```bash
pnpm dev
```

### 生产构建

```bash
pnpm build
```

### 运行测试

```bash
pnpm test
```

## 项目结构

```text
src/
  api/          Notion API 客户端与 Obsidian 请求适配层
  components/   Svelte 侧边栏 UI
  converter/    Notion Block 到 Markdown 的转换逻辑
  modals/       Obsidian 弹窗
  tools/        日志工具
  views/        自定义 Obsidian 侧边栏视图
  importer.ts   文件导入与同步逻辑
  main.ts       插件入口
  settings.ts   插件设置页
```

## 当前限制

- 目前只支持部分 Notion Block 转 Markdown
- 当前转换器还没有完整展开嵌套 Block 结构
- 同步逻辑会遍历导入目录中的 Markdown 内容匹配 `notion_id`，当导入文件很多时可能会变慢
- 文件名基于页面标题生成，只有发生重名时才会追加 ID 后缀

## 技术栈

- TypeScript
- Svelte
- Rollup
- Jest
- `@notionhq/client`

## License

如果这个仓库准备公开发布，建议在这里补充许可证说明。
