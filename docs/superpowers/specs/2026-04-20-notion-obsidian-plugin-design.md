# Obsidian Notion Importer Plugin — 设计文档

**日期：** 2026-04-20  
**技术栈：** TypeScript + Svelte + Obsidian Plugin API  
**阶段：** MVP

---

## 1. 项目目标

在 Obsidian 中浏览、搜索、查看 Notion 文章，并支持一键将 Notion 文章导入为 Obsidian Markdown 笔记。

---

## 2. 功能范围（MVP）

| 功能 | 说明 |
|------|------|
| API Key 配置 | Settings 中配置 Notion Integration API Key，验证连通性 |
| 来源管理 | Settings 中搜索并添加有权限的 Page / Database 作为侧边栏入口 |
| 侧边栏列表 | 展示配置的一级 Page/Database，点击展开子文章列表，分页（每页 20 条） |
| Database 搜索 | Database 入口展开后支持按关键词搜索条目 |
| 文章详情查看 | 点击文章打开 Modal 渲染文章内容（Markdown 预览） |
| 一键导入 | 将 Notion 文章转换为 Markdown 写入 Obsidian 指定文件夹 |
| 同步更新 | 对已导入文章重新拉取最新内容并覆盖本地文件 |
| 导入位置配置 | Settings 中配置统一的导入目标文件夹 |

**不在 MVP 范围内：**
- 后台自动同步
- 数据库表格样式渲染
- 用户选择详情展示位置（Tab/Sidebar/Modal 配置项，后续版本添加）
- 完整 Notion Block 类型支持（不支持的类型降级处理）

---

## 3. 整体架构

```
obsidian-notion-importer/
├── src/
│   ├── main.ts                  # 插件入口，注册视图/命令/设置
│   ├── settings.ts              # Settings 数据模型 + SettingTab 类
│   ├── api/
│   │   └── notion.ts            # Notion API 封装
│   ├── converter/
│   │   └── notion-to-md.ts      # Notion Block → Markdown 转换器
│   ├── views/
│   │   ├── SidebarView.ts       # Obsidian ItemView，挂载 Svelte Sidebar 组件
│   │   └── ArticleTabView.ts    # Obsidian ItemView，挂载 Svelte ArticleDetail 组件
│   ├── modals/
│   │   └── ArticleModal.ts      # Obsidian Modal，挂载 Svelte ArticleDetail 组件
│   └── components/
│       ├── Sidebar.svelte        # 侧边栏主组件（树形列表 + 搜索 + 分页）
│       ├── ArticleDetail.svelte  # 核心复用组件（文章详情渲染 + 导入操作）
│       └── ArticleList.svelte    # 文章列表子组件
├── styles.css
├── manifest.json
└── package.json
```

**数据流：**
```
Settings(API Key + Sources)
    ↓
notion.ts (Notion REST API)
    ↓
Svelte 组件（渲染列表 / 文章内容）
    ↓
notion-to-md.ts（Block → Markdown）
    ↓
Obsidian Vault（写入 .md 文件）
```

---

## 4. Settings 设计

### 数据模型

```typescript
interface NotionImporterSettings {
  apiKey: string;
  selectedSources: NotionSource[];  // 配置的 Page/Database 入口
  importFolder: string;             // 默认 "Notion"
}

interface NotionSource {
  id: string;
  title: string;
  type: 'page' | 'database';
}
```

### Settings Tab 交互

1. **API Key 输入框** + "验证"按钮 → 调用 `notion.search('')` 测试连通性，显示成功/失败提示
2. **"添加入口"按钮** → 弹出搜索框，搜索 Workspace 内有权限的 Page/Database → 选中后加入列表
3. **入口列表** → 每条目可删除，保存后侧边栏刷新
4. **导入文件夹** → 文本输入，默认值 `Notion`

---

## 5. 侧边栏设计

**展示结构（树形）：**
```
📄 我的工作区页面          ← 一级：Page 入口（默认折叠）
  📝 文章标题 A             ← 点击打开 ArticleModal
  📝 文章标题 B
  [加载更多] (20/45)

🗃️ 产品文档数据库          ← 一级：Database 入口（默认折叠）
  🔍 [搜索框]
  📝 需求文档 v1
  📝 需求文档 v2
  [加载更多] (20/30)
```

**交互规则：**
- 一级入口点击展开，触发 API 加载子条目（首次）
- 每页 20 条，底部"加载更多"按钮，显示 `(已显示数/总数)`
- Database 搜索框输入时调用 API 过滤，debounce 300ms
- 点击文章条目 → 打开 `ArticleModal`
- 每条文章右侧显示导入图标按钮，点击直接导入无需打开详情

---

## 6. 文章详情组件（ArticleDetail.svelte）

**复用模式：**
```typescript
// 三个容器都使用同一组件
new ArticleDetail({ target: containerEl, props: { pageId, plugin } })
```

**展示内容：**
- 标题、创建时间、最后编辑时间
- 文章内容：Notion Blocks → Markdown → `MarkdownRenderer.renderMarkdown` 渲染
- 顶部操作栏：「导入」按钮 + 「同步更新」按钮（已导入时显示）

---

## 7. 导入 / 同步逻辑（notion-to-md.ts）

**转换流程：**
```
getPageBlocks(pageId) 递归获取所有 Block
    ↓
convertBlocks(blocks) → Markdown 字符串
    ↓
注入 Front Matter
    ↓
写入 {importFolder}/{页面标题}.md
```

**Front Matter 格式：**
```yaml
---
notion_id: <page_id>
notion_url: <page_url>
synced_at: <ISO timestamp>
---
```

**同步更新逻辑：**
- 扫描 `importFolder` 下所有 `.md` 文件，读取 front matter 中的 `notion_id` 匹配
- 已存在：覆盖内容，更新 `synced_at`，文件名保持不变
- 不存在：等同首次导入

**边界情况：**
- `importFolder` 不存在时自动创建
- 文件名冲突（同名不同 notion_id）：新文件追加 `_{notion_id 前8位}.md` 后缀

**支持的 Block 类型（MVP）：**

| Block 类型 | Markdown 输出 |
|-----------|--------------|
| paragraph | 普通文本 |
| heading_1/2/3 | `#` / `##` / `###` |
| bulleted_list_item | `- ` |
| numbered_list_item | `1. ` |
| to_do | `- [ ]` / `- [x]` |
| code | ` ```lang ... ``` ` |
| quote | `> ` |
| divider | `---` |
| image | `![](url)` |

**不支持的类型：** 降级为 `> [unsupported block: {type}]`，不报错中断。

---

## 8. Notion API 封装（notion.ts）

所有请求使用 Obsidian `requestUrl`（避免 CORS），不引入 Notion SDK。

| 方法 | Notion 端点 | 用途 |
|------|------------|------|
| `search(query)` | `POST /search` | 验证 Key，搜索 Page/Database |
| `getPageChildren(pageId, cursor?)` | `GET /blocks/{id}/children` | 获取子页面列表（分页） |
| `queryDatabase(dbId, filter?, cursor?)` | `POST /databases/{id}/query` | 查询数据库（分页 + 搜索） |
| `getPageBlocks(pageId)` | 递归 `GET /blocks/{id}/children` | 获取完整文章内容 |
| `getPage(pageId)` | `GET /pages/{id}` | 获取页面元数据 |

**请求头：**
```
Authorization: Bearer {apiKey}
Notion-Version: 2022-06-28
Content-Type: application/json
```

---

## 9. 后续版本规划（非 MVP）

- Settings 中配置详情展示位置（Modal / Tab / Sidebar）
- 数据库表格视图渲染
- 批量导入（选中多篇一次性导入）
- 后台自动同步（定时任务）
- 更多 Block 类型支持（toggle、callout、embed 等）
