# Obsidian Notion Importer Plugin - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Obsidian plugin that lets users browse, search, view, and import Notion articles directly within Obsidian.

**Architecture:** TypeScript + Svelte plugin. A persistent sidebar (ItemView) shows a tree of configured Notion sources; clicking an article opens a reusable `ArticleDetail.svelte` component inside an Obsidian Modal. All Notion REST calls go through a thin `NotionClient` class wrapping `requestUrl`. A pure `converter/notion-to-md.ts` module handles Notion Blocks → Markdown. An `Importer` class handles writing files to the vault.

**Tech Stack:** TypeScript 5, Svelte 4, Rollup 3, Jest 29 + ts-jest, Obsidian Plugin API (≥0.15.0)

---

## File Map

| File | Purpose |
|------|---------|
| `manifest.json` | Plugin metadata |
| `package.json` | Dependencies and build scripts |
| `rollup.config.js` | Rollup build config with Svelte + TypeScript |
| `tsconfig.json` | TypeScript compiler config |
| `styles.css` | Plugin CSS |
| `jest.config.js` | Jest test runner config |
| `src/main.ts` | Plugin entry: registers views, commands, settings tab |
| `src/types.ts` | All shared TypeScript interfaces |
| `src/settings.ts` | Settings model re-export + SettingTab UI class |
| `src/api/notion.ts` | Notion REST API client (`NotionClient` class) |
| `src/converter/notion-to-md.ts` | Pure Notion Block → Markdown functions |
| `src/importer.ts` | Vault write logic: `importPage`, `syncPage` |
| `src/views/SidebarView.ts` | Obsidian `ItemView` that mounts `Sidebar.svelte` |
| `src/modals/ArticleModal.ts` | Obsidian `Modal` that mounts `ArticleDetail.svelte` |
| `src/modals/AddSourceModal.ts` | Modal to search and add a Notion source in Settings |
| `src/components/Sidebar.svelte` | Root sidebar component (source tree) |
| `src/components/ArticleList.svelte` | Paginated article list for one source |
| `src/components/ArticleDetail.svelte` | Article renderer + Import/Sync buttons |
| `tests/__mocks__/obsidian.ts` | Jest mock for the `obsidian` module |
| `tests/api/notion.test.ts` | Unit tests for `NotionClient` |
| `tests/converter/notion-to-md.test.ts` | Unit tests for converter functions |

---

### Task 1: Project Scaffold

**Files:**
- Create: `manifest.json`
- Create: `package.json`
- Create: `rollup.config.js`
- Create: `tsconfig.json`
- Create: `styles.css`
- Create: `jest.config.js`
- Create: `tests/__mocks__/obsidian.ts`
- Create: `src/main.ts` (stub)

- [ ] **Step 1: Create manifest.json**

```json
{
  "id": "obsidian-notion-importer",
  "name": "Notion Importer",
  "version": "1.0.0",
  "minAppVersion": "0.15.0",
  "description": "Browse, search, and import Notion articles into Obsidian",
  "author": "Author Name",
  "authorUrl": "",
  "isDesktopOnly": false
}
```

- [ ] **Step 2: Create package.json**

```json
{
  "name": "obsidian-notion-importer",
  "version": "1.0.0",
  "scripts": {
    "dev": "rollup --config rollup.config.js -w",
    "build": "rollup --config rollup.config.js --environment BUILD:production",
    "test": "jest"
  },
  "devDependencies": {
    "@rollup/plugin-commonjs": "^25.0.7",
    "@rollup/plugin-node-resolve": "^15.2.3",
    "@rollup/plugin-typescript": "^11.1.6",
    "@types/jest": "^29.5.12",
    "@types/node": "^20.14.0",
    "builtin-modules": "^3.3.0",
    "jest": "^29.7.0",
    "obsidian": "latest",
    "rollup": "^3.29.5",
    "rollup-plugin-svelte": "^7.2.2",
    "svelte": "^4.2.18",
    "ts-jest": "^29.1.4",
    "tslib": "^2.6.3",
    "typescript": "^5.4.5"
  }
}
```

- [ ] **Step 3: Create rollup.config.js**

```js
import svelte from 'rollup-plugin-svelte';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import builtins from 'builtin-modules';

const isProd = process.env.BUILD === 'production';

export default {
  input: 'src/main.ts',
  output: {
    dir: '.',
    sourcemap: isProd ? false : 'inline',
    format: 'cjs',
    exports: 'default',
  },
  external: ['obsidian', ...builtins],
  plugins: [
    svelte({ emitCss: false }),
    typescript({ sourceMap: !isProd, inlineSources: !isProd }),
    nodeResolve({ browser: true }),
    commonjs(),
  ],
};
```

- [ ] **Step 4: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "inlineSourceMap": true,
    "inlineSources": true,
    "module": "ESNext",
    "target": "ES6",
    "allowSyntheticDefaultImports": true,
    "moduleResolution": "Node",
    "importHelpers": true,
    "isolatedModules": true,
    "strictNullChecks": true,
    "lib": ["ES6", "DOM"],
    "types": ["node"]
  },
  "include": ["src/**/*.ts", "src/**/*.svelte"]
}
```

- [ ] **Step 5: Create styles.css**

```css
/* Obsidian Notion Importer */
.notion-sidebar .notion-source-header {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  padding: 4px 8px;
  font-weight: 600;
  border-radius: 4px;
}
.notion-sidebar .notion-source-header:hover {
  background: var(--background-secondary);
}
.notion-sidebar .notion-article-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 8px 2px 24px;
  cursor: pointer;
  border-radius: 4px;
}
.notion-sidebar .notion-article-item:hover {
  background: var(--background-secondary);
}
.notion-sidebar .notion-import-btn {
  opacity: 0;
  padding: 2px 6px;
  font-size: 12px;
  border-radius: 3px;
}
.notion-sidebar .notion-article-item:hover .notion-import-btn {
  opacity: 1;
}
.notion-sidebar .notion-load-more {
  padding: 4px 8px 4px 24px;
  font-size: 12px;
  color: var(--text-muted);
  cursor: pointer;
}
.notion-sidebar .notion-search-input {
  width: 100%;
  margin: 4px 0;
  padding: 4px 8px 4px 24px;
  font-size: 13px;
  background: var(--background-secondary);
  border: none;
  border-radius: 4px;
}
.notion-detail-header { margin-bottom: 16px; }
.notion-detail-meta { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
.notion-detail-actions { display: flex; gap: 8px; margin-top: 12px; }
.notion-empty-state { padding: 16px; color: var(--text-muted); font-size: 13px; }
.notion-result-row { padding: 6px 8px; cursor: pointer; border-radius: 4px; }
.notion-result-row:hover { background: var(--background-secondary); }
```

- [ ] **Step 6: Create jest.config.js**

```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleNameMapper: {
    obsidian: '<rootDir>/tests/__mocks__/obsidian.ts',
  },
  testMatch: ['**/tests/**/*.test.ts'],
};
```

- [ ] **Step 7: Create tests/__mocks__/obsidian.ts**

```typescript
export const requestUrl = jest.fn();
export const normalizePath = (p: string) => p;
export class Plugin { app: any = { vault: { getFiles: () => [], read: jest.fn(), create: jest.fn(), modify: jest.fn(), createFolder: jest.fn(), adapter: { exists: jest.fn() } } }; }
export class ItemView { contentEl: any = { empty: jest.fn(), createEl: jest.fn() }; }
export class Modal { contentEl: any = { empty: jest.fn() }; open = jest.fn(); close = jest.fn(); }
export class PluginSettingTab {}
export class Setting {
  setName() { return this; }
  setDesc() { return this; }
  addText(cb: (t: any) => any) { cb({ setPlaceholder: () => ({ setValue: () => ({ onChange: () => ({}) }) }) }); return this; }
  addButton(cb: (b: any) => any) { cb({ setButtonText: () => ({ onClick: () => ({}) }) }); return this; }
}
export class Notice { constructor(_msg: string) {} }
export const MarkdownRenderer = { renderMarkdown: jest.fn() };
```

- [ ] **Step 8: Create src/main.ts stub**

```typescript
import { Plugin } from 'obsidian';

export default class NotionImporterPlugin extends Plugin {
  async onload() {
    console.log('Notion Importer loaded');
  }
  async onunload() {}
}
```

- [ ] **Step 9: Install dependencies**

Run: `pnpm install`
Expected: `node_modules/` created with no errors.

- [ ] **Step 10: Verify build**

Run: `pnpm build`
Expected: `main.js` created in project root, no errors.

- [ ] **Step 11: Commit**

```bash
git init
git add .
git commit -m "feat: initialize obsidian notion importer plugin scaffold"
```

---

### Task 2: Shared Types

**Files:**
- Create: `src/types.ts`
- Create: `src/types/svelte-shims.d.ts`

- [ ] **Step 1: Create src/types.ts**

```typescript
export interface NotionImporterSettings {
  apiKey: string;
  selectedSources: NotionSource[];
  importFolder: string;
}

export const DEFAULT_SETTINGS: NotionImporterSettings = {
  apiKey: '',
  selectedSources: [],
  importFolder: 'Notion',
};

export interface NotionSource {
  id: string;
  title: string;
  type: 'page' | 'database';
}

export interface NotionPage {
  id: string;
  url: string;
  created_time: string;
  last_edited_time: string;
  properties: Record<string, NotionProperty>;
  object: 'page';
  parent: { type: string; database_id?: string; page_id?: string; workspace?: boolean };
}

export interface NotionDatabase {
  id: string;
  title: Array<{ plain_text: string }>;
  object: 'database';
}

export type NotionObject = NotionPage | NotionDatabase;

export interface NotionProperty {
  type: string;
  title?: Array<{ plain_text: string }>;
  [key: string]: any;
}

export interface NotionBlock {
  id: string;
  type: string;
  has_children: boolean;
  [key: string]: any;
}

export interface NotionRichText {
  plain_text: string;
  annotations: {
    bold: boolean;
    italic: boolean;
    code: boolean;
    strikethrough: boolean;
    underline: boolean;
  };
  href: string | null;
}

export interface NotionListResult<T> {
  results: T[];
  has_more: boolean;
  next_cursor: string | null;
}
```

- [ ] **Step 2: Create src/types/svelte-shims.d.ts**

```typescript
declare module '*.svelte' {
  import type { ComponentType } from 'svelte';
  const component: ComponentType;
  export default component;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/types.ts src/types/svelte-shims.d.ts
git commit -m "feat: add shared TypeScript types and Svelte module shim"
```

---

### Task 3: Notion API Client

**Files:**
- Create: `src/api/notion.ts`
- Create: `tests/api/notion.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/api/notion.test.ts`:

```typescript
import { requestUrl } from 'obsidian';
import { NotionClient, getPageTitle } from '../../src/api/notion';
import type { NotionPage } from '../../src/types';

const mockRequestUrl = requestUrl as jest.Mock;

describe('NotionClient', () => {
  let client: NotionClient;

  beforeEach(() => {
    client = new NotionClient('test-api-key');
    mockRequestUrl.mockReset();
  });

  const mockResponse = (data: object) =>
    mockRequestUrl.mockResolvedValue({ json: data });

  describe('search', () => {
    it('calls search endpoint with query and correct headers', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.search('my query');
      expect(mockRequestUrl).toHaveBeenCalledWith({
        url: 'https://api.notion.com/v1/search',
        method: 'POST',
        headers: {
          Authorization: 'Bearer test-api-key',
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: 'my query', page_size: 20 }),
      });
    });

    it('returns parsed results', async () => {
      mockResponse({ results: [{ id: '1', object: 'page' }], has_more: false, next_cursor: null });
      const result = await client.search('');
      expect(result.results).toHaveLength(1);
    });
  });

  describe('getPageChildren', () => {
    it('calls blocks children endpoint without cursor', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.getPageChildren('page-id');
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/blocks/page-id/children?page_size=20',
          method: 'GET',
        })
      );
    });

    it('appends start_cursor when provided', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.getPageChildren('page-id', 'cursor-123');
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/blocks/page-id/children?page_size=20&start_cursor=cursor-123',
        })
      );
    });
  });

  describe('queryDatabase', () => {
    it('calls database query endpoint without cursor', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.queryDatabase('db-id', null);
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/databases/db-id/query',
          method: 'POST',
        })
      );
      const body = JSON.parse(mockRequestUrl.mock.calls[0][0].body);
      expect(body.page_size).toBe(20);
      expect(body.start_cursor).toBeUndefined();
    });

    it('includes start_cursor in body when provided', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.queryDatabase('db-id', 'cursor-abc');
      const body = JSON.parse(mockRequestUrl.mock.calls[0][0].body);
      expect(body.start_cursor).toBe('cursor-abc');
    });
  });

  describe('getPage', () => {
    it('fetches page by id', async () => {
      mockResponse({ id: 'page-id', object: 'page', properties: {}, created_time: '', last_edited_time: '', url: '', parent: { type: 'workspace', workspace: true } });
      const page = await client.getPage('page-id');
      expect(page.id).toBe('page-id');
    });
  });
});

describe('getPageTitle', () => {
  it('returns title from title-type property', () => {
    const page: NotionPage = {
      id: '1', url: '', created_time: '', last_edited_time: '', object: 'page',
      parent: { type: 'workspace', workspace: true },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'My Title' }] },
      },
    };
    expect(getPageTitle(page)).toBe('My Title');
  });

  it('returns Untitled when no title property exists', () => {
    const page: NotionPage = {
      id: '1', url: '', created_time: '', last_edited_time: '', object: 'page',
      parent: { type: 'workspace', workspace: true },
      properties: {},
    };
    expect(getPageTitle(page)).toBe('Untitled');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test -- tests/api/notion.test.ts`
Expected: FAIL — `NotionClient` not found.

- [ ] **Step 3: Create src/api/notion.ts**

```typescript
import { requestUrl } from 'obsidian';
import type { NotionListResult, NotionPage, NotionObject, NotionBlock } from '../types';

const BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';
const PAGE_SIZE = 20;

export class NotionClient {
  private headers: Record<string, string>;

  constructor(apiKey: string) {
    this.headers = {
      Authorization: `Bearer ${apiKey}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    };
  }

  async search(query: string): Promise<NotionListResult<NotionObject>> {
    const res = await requestUrl({
      url: `${BASE_URL}/search`,
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ query, page_size: PAGE_SIZE }),
    });
    return res.json;
  }

  async getPageChildren(pageId: string, cursor?: string | null): Promise<NotionListResult<NotionObject>> {
    let url = `${BASE_URL}/blocks/${pageId}/children?page_size=${PAGE_SIZE}`;
    if (cursor) url += `&start_cursor=${cursor}`;
    const res = await requestUrl({ url, method: 'GET', headers: this.headers });
    return res.json;
  }

  async queryDatabase(dbId: string, cursor: string | null): Promise<NotionListResult<NotionObject>> {
    const body: Record<string, any> = { page_size: PAGE_SIZE };
    if (cursor) body.start_cursor = cursor;
    const res = await requestUrl({
      url: `${BASE_URL}/databases/${dbId}/query`,
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });
    return res.json;
  }

  async getPage(pageId: string): Promise<NotionPage> {
    const res = await requestUrl({
      url: `${BASE_URL}/pages/${pageId}`,
      method: 'GET',
      headers: this.headers,
    });
    return res.json;
  }

  async getBlockChildren(blockId: string, cursor?: string | null): Promise<NotionListResult<NotionBlock>> {
    let url = `${BASE_URL}/blocks/${blockId}/children?page_size=100`;
    if (cursor) url += `&start_cursor=${cursor}`;
    const res = await requestUrl({ url, method: 'GET', headers: this.headers });
    return res.json;
  }

  async getAllBlocks(blockId: string): Promise<NotionBlock[]> {
    const blocks: NotionBlock[] = [];
    let cursor: string | null = null;
    do {
      const result = await this.getBlockChildren(blockId, cursor);
      blocks.push(...result.results);
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);
    return blocks;
  }
}

export function getPageTitle(page: NotionPage): string {
  for (const value of Object.values(page.properties)) {
    if (value.type === 'title' && Array.isArray(value.title) && value.title.length > 0) {
      return value.title.map((t: any) => t.plain_text).join('');
    }
  }
  return 'Untitled';
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test -- tests/api/notion.test.ts`
Expected: PASS — 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/api/notion.ts tests/api/notion.test.ts
git commit -m "feat: add Notion API client with unit tests"
```

---

### Task 4: Notion → Markdown Converter

**Files:**
- Create: `src/converter/notion-to-md.ts`
- Create: `tests/converter/notion-to-md.test.ts`

- [ ] **Step 1: Write failing tests**

Create `tests/converter/notion-to-md.test.ts`:

```typescript
import { richTextToMarkdown, convertBlock, convertBlocks, buildFrontMatter } from '../../src/converter/notion-to-md';
import type { NotionBlock, NotionRichText } from '../../src/types';

function rt(text: string, ann: Partial<NotionRichText['annotations']> = {}): NotionRichText {
  return {
    plain_text: text,
    annotations: { bold: false, italic: false, code: false, strikethrough: false, underline: false, ...ann },
    href: null,
  };
}

function block(type: string, content: Record<string, any>): NotionBlock {
  return { id: 'id', type, has_children: false, [type]: content };
}

describe('richTextToMarkdown', () => {
  it('returns plain text unchanged', () => {
    expect(richTextToMarkdown([rt('hello')])).toBe('hello');
  });
  it('wraps bold', () => {
    expect(richTextToMarkdown([rt('b', { bold: true })])).toBe('**b**');
  });
  it('wraps italic', () => {
    expect(richTextToMarkdown([rt('i', { italic: true })])).toBe('*i*');
  });
  it('wraps inline code', () => {
    expect(richTextToMarkdown([rt('c', { code: true })])).toBe('`c`');
  });
  it('wraps strikethrough', () => {
    expect(richTextToMarkdown([rt('s', { strikethrough: true })])).toBe('~~s~~');
  });
  it('concatenates multiple items', () => {
    expect(richTextToMarkdown([rt('a '), rt('b', { bold: true })])).toBe('a **b**');
  });
  it('returns empty string for empty array', () => {
    expect(richTextToMarkdown([])).toBe('');
  });
});

describe('convertBlock', () => {
  it('paragraph', () => {
    expect(convertBlock(block('paragraph', { rich_text: [rt('Hello')] }))).toBe('Hello\n\n');
  });
  it('heading_1', () => {
    expect(convertBlock(block('heading_1', { rich_text: [rt('H1')] }))).toBe('# H1\n\n');
  });
  it('heading_2', () => {
    expect(convertBlock(block('heading_2', { rich_text: [rt('H2')] }))).toBe('## H2\n\n');
  });
  it('heading_3', () => {
    expect(convertBlock(block('heading_3', { rich_text: [rt('H3')] }))).toBe('### H3\n\n');
  });
  it('bulleted_list_item', () => {
    expect(convertBlock(block('bulleted_list_item', { rich_text: [rt('item')] }))).toBe('- item\n');
  });
  it('numbered_list_item', () => {
    expect(convertBlock(block('numbered_list_item', { rich_text: [rt('step')] }))).toBe('1. step\n');
  });
  it('to_do unchecked', () => {
    expect(convertBlock(block('to_do', { checked: false, rich_text: [rt('task')] }))).toBe('- [ ] task\n');
  });
  it('to_do checked', () => {
    expect(convertBlock(block('to_do', { checked: true, rich_text: [rt('done')] }))).toBe('- [x] done\n');
  });
  it('code block', () => {
    expect(convertBlock(block('code', { language: 'typescript', rich_text: [rt('const x = 1')] })))
      .toBe('```typescript\nconst x = 1\n```\n\n');
  });
  it('quote', () => {
    expect(convertBlock(block('quote', { rich_text: [rt('cited')] }))).toBe('> cited\n\n');
  });
  it('divider', () => {
    expect(convertBlock(block('divider', {}))).toBe('---\n\n');
  });
  it('external image', () => {
    expect(convertBlock(block('image', { type: 'external', external: { url: 'https://example.com/a.png' } })))
      .toBe('![](https://example.com/a.png)\n\n');
  });
  it('file image', () => {
    expect(convertBlock(block('image', { type: 'file', file: { url: 'https://s3.aws.com/a.png' } })))
      .toBe('![](https://s3.aws.com/a.png)\n\n');
  });
  it('unsupported block type degrades gracefully', () => {
    expect(convertBlock(block('toggle', { rich_text: [] }))).toBe('> [unsupported block: toggle]\n\n');
  });
});

describe('convertBlocks', () => {
  it('joins multiple blocks', () => {
    const blocks = [
      block('heading_1', { rich_text: [rt('Title')] }),
      block('paragraph', { rich_text: [rt('Body')] }),
    ];
    expect(convertBlocks(blocks)).toBe('# Title\n\nBody\n\n');
  });
});

describe('buildFrontMatter', () => {
  it('produces valid front matter', () => {
    const result = buildFrontMatter('abc-123', 'https://notion.so/page', '2024-01-01T00:00:00.000Z');
    expect(result).toBe('---\nnotion_id: abc-123\nnotion_url: https://notion.so/page\nsynced_at: 2024-01-01T00:00:00.000Z\n---\n\n');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm test -- tests/converter/notion-to-md.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create src/converter/notion-to-md.ts**

```typescript
import type { NotionBlock, NotionRichText } from '../types';

export function richTextToMarkdown(richText: NotionRichText[]): string {
  if (!richText || richText.length === 0) return '';
  return richText.map(rt => {
    let text = rt.plain_text;
    const { bold, italic, code, strikethrough } = rt.annotations;
    if (code) text = `\`${text}\``;
    if (bold) text = `**${text}**`;
    if (italic) text = `*${text}*`;
    if (strikethrough) text = `~~${text}~~`;
    return text;
  }).join('');
}

export function convertBlock(block: NotionBlock): string {
  const type = block.type;
  const data = block[type];
  switch (type) {
    case 'paragraph':
      return richTextToMarkdown(data.rich_text) + '\n\n';
    case 'heading_1':
      return `# ${richTextToMarkdown(data.rich_text)}\n\n`;
    case 'heading_2':
      return `## ${richTextToMarkdown(data.rich_text)}\n\n`;
    case 'heading_3':
      return `### ${richTextToMarkdown(data.rich_text)}\n\n`;
    case 'bulleted_list_item':
      return `- ${richTextToMarkdown(data.rich_text)}\n`;
    case 'numbered_list_item':
      return `1. ${richTextToMarkdown(data.rich_text)}\n`;
    case 'to_do': {
      const check = data.checked ? 'x' : ' ';
      return `- [${check}] ${richTextToMarkdown(data.rich_text)}\n`;
    }
    case 'code': {
      const lang = data.language || '';
      return `\`\`\`${lang}\n${richTextToMarkdown(data.rich_text)}\n\`\`\`\n\n`;
    }
    case 'quote':
      return `> ${richTextToMarkdown(data.rich_text)}\n\n`;
    case 'divider':
      return `---\n\n`;
    case 'image': {
      const url = data.type === 'external' ? data.external.url : data.file.url;
      return `![](${url})\n\n`;
    }
    default:
      return `> [unsupported block: ${type}]\n\n`;
  }
}

export function convertBlocks(blocks: NotionBlock[]): string {
  return blocks.map(convertBlock).join('');
}

export function buildFrontMatter(notionId: string, notionUrl: string, syncedAt: string): string {
  return `---\nnotion_id: ${notionId}\nnotion_url: ${notionUrl}\nsynced_at: ${syncedAt}\n---\n\n`;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm test -- tests/converter/notion-to-md.test.ts`
Expected: PASS — 19 tests.

- [ ] **Step 5: Commit**

```bash
git add src/converter/notion-to-md.ts tests/converter/notion-to-md.test.ts
git commit -m "feat: add Notion-to-Markdown converter with unit tests"
```

---

### Task 5: Importer

**Files:**
- Create: `src/importer.ts`

- [ ] **Step 1: Create src/importer.ts**

```typescript
import { App, Notice, normalizePath, TFile } from 'obsidian';
import type { NotionPage, NotionImporterSettings } from './types';
import { NotionClient, getPageTitle } from './api/notion';
import { buildFrontMatter, convertBlocks } from './converter/notion-to-md';

export class Importer {
  private app: App;
  private settings: NotionImporterSettings;

  constructor(app: App, settings: NotionImporterSettings) {
    this.app = app;
    this.settings = settings;
  }

  async importPage(page: NotionPage): Promise<void> {
    const client = new NotionClient(this.settings.apiKey);
    const title = getPageTitle(page);
    const blocks = await client.getAllBlocks(page.id);
    const syncedAt = new Date().toISOString();
    const markdown = buildFrontMatter(page.id, page.url, syncedAt) + convertBlocks(blocks);
    await this.ensureFolder(this.settings.importFolder);
    const filePath = await this.resolveFilePath(title, page.id);
    await this.app.vault.create(filePath, markdown);
    new Notice(`Imported: ${title}`);
  }

  async syncPage(page: NotionPage): Promise<void> {
    const existing = await this.findFileByNotionId(page.id);
    if (!existing) {
      await this.importPage(page);
      return;
    }
    const client = new NotionClient(this.settings.apiKey);
    const blocks = await client.getAllBlocks(page.id);
    const syncedAt = new Date().toISOString();
    const markdown = buildFrontMatter(page.id, page.url, syncedAt) + convertBlocks(blocks);
    await this.app.vault.modify(existing, markdown);
    new Notice(`Synced: ${existing.basename}`);
  }

  private async ensureFolder(folderPath: string): Promise<void> {
    const normalized = normalizePath(folderPath);
    if (!(await this.app.vault.adapter.exists(normalized))) {
      await this.app.vault.createFolder(normalized);
    }
  }

  private async resolveFilePath(title: string, notionId: string): Promise<string> {
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, '_');
    const base = normalizePath(`${this.settings.importFolder}/${safeTitle}.md`);
    if (!(await this.app.vault.adapter.exists(base))) return base;
    const shortId = notionId.replace(/-/g, '').substring(0, 8);
    return normalizePath(`${this.settings.importFolder}/${safeTitle}_${shortId}.md`);
  }

  private async findFileByNotionId(notionId: string): Promise<TFile | null> {
    const folder = normalizePath(this.settings.importFolder);
    const files = this.app.vault.getFiles().filter(f => f.path.startsWith(folder) && f.extension === 'md');
    for (const file of files) {
      const content = await this.app.vault.read(file);
      if (content.includes(`notion_id: ${notionId}`)) return file;
    }
    return null;
  }
}
```

- [ ] **Step 2: Verify build**

Run: `pnpm build`
Expected: success.

- [ ] **Step 3: Commit**

```bash
git add src/importer.ts
git commit -m "feat: add import and sync logic"
```

---

### Task 6: Settings

> **UI Design:** Use pencil MCP to read `design/plugin.pen` → frame `"Settings Tab"` for pixel-accurate layout restoration. Color tokens: `$bg-surface`, `$bg-elevated`, `$accent` (#CBA6F7), `$text-1/2/3`, `$border-color`, `$success`, `$info`.

**Files:**
- Create: `src/settings.ts`
- Create: `src/modals/AddSourceModal.ts`

- [ ] **Step 1: Create src/modals/AddSourceModal.ts**

```typescript
import { App, Modal, Setting, Notice } from 'obsidian';
import type NotionImporterPlugin from '../main';
import type { NotionSource, NotionObject, NotionPage } from '../types';
import { NotionClient } from '../api/notion';

export class AddSourceModal extends Modal {
  private plugin: NotionImporterPlugin;
  private onSelect: (source: NotionSource) => void;
  private results: NotionObject[] = [];
  private resultsEl!: HTMLElement;

  constructor(app: App, plugin: NotionImporterPlugin, onSelect: (source: NotionSource) => void) {
    super(app);
    this.plugin = plugin;
    this.onSelect = onSelect;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h3', { text: 'Add Notion Source' });

    new Setting(contentEl).setName('Search').addText(text => {
      text.setPlaceholder('Search pages and databases...').onChange(async value => {
        await this.doSearch(value);
        this.renderResults();
      });
      setTimeout(() => text.inputEl.focus(), 50);
    });

    this.resultsEl = contentEl.createDiv('notion-search-results');
    this.doSearch('').then(() => this.renderResults());
  }

  private async doSearch(query: string): Promise<void> {
    try {
      const client = new NotionClient(this.plugin.settings.apiKey);
      const res = await client.search(query);
      this.results = res.results;
    } catch {
      new Notice('Failed to search Notion. Check your API key in settings.');
      this.results = [];
    }
  }

  private renderResults(): void {
    this.resultsEl.empty();
    if (this.results.length === 0) {
      this.resultsEl.createEl('p', { text: 'No results found.', cls: 'notion-empty-state' });
      return;
    }
    this.results.forEach(obj => {
      const title = obj.object === 'database'
        ? ((obj as any).title?.map((t: any) => t.plain_text).join('') || 'Untitled')
        : this.extractPageTitle(obj as NotionPage);
      const row = this.resultsEl.createDiv('notion-result-row');
      row.createSpan({ text: `${obj.object === 'database' ? '🗃 ' : '📄 '}${title}` });
      row.addEventListener('click', () => {
        this.onSelect({ id: obj.id, title, type: obj.object as 'page' | 'database' });
        this.close();
      });
    });
  }

  private extractPageTitle(page: NotionPage): string {
    for (const value of Object.values(page.properties || {})) {
      if (value.type === 'title' && Array.isArray(value.title) && value.title.length > 0) {
        return value.title.map((t: any) => t.plain_text).join('');
      }
    }
    return 'Untitled';
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
```

- [ ] **Step 2: Create src/settings.ts**

```typescript
import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import type NotionImporterPlugin from './main';
import type { NotionSource } from './types';
import { NotionClient } from './api/notion';

export { DEFAULT_SETTINGS } from './types';
export type { NotionImporterSettings } from './types';

export class NotionImporterSettingTab extends PluginSettingTab {
  plugin: NotionImporterPlugin;

  constructor(app: App, plugin: NotionImporterPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'Notion Importer Settings' });

    new Setting(containerEl)
      .setName('Notion API Key')
      .setDesc('Your Notion integration token (starts with secret_)')
      .addText(text =>
        text
          .setPlaceholder('secret_...')
          .setValue(this.plugin.settings.apiKey)
          .onChange(async value => {
            this.plugin.settings.apiKey = value;
            await this.plugin.saveSettings();
          })
      )
      .addButton(btn =>
        btn.setButtonText('Verify').onClick(async () => {
          try {
            const client = new NotionClient(this.plugin.settings.apiKey);
            await client.search('');
            new Notice('✓ Notion API key is valid');
          } catch {
            new Notice('✗ Failed to connect. Check your API key.');
          }
        })
      );

    new Setting(containerEl)
      .setName('Import Folder')
      .setDesc('Vault folder where imported articles are saved')
      .addText(text =>
        text
          .setPlaceholder('Notion')
          .setValue(this.plugin.settings.importFolder)
          .onChange(async value => {
            this.plugin.settings.importFolder = value || 'Notion';
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Notion Sources')
      .setDesc('Pages and databases shown in the sidebar')
      .addButton(btn =>
        btn.setButtonText('Add Source').onClick(async () => {
          const { AddSourceModal } = await import('./modals/AddSourceModal');
          new AddSourceModal(this.app, this.plugin, async (source: NotionSource) => {
            this.plugin.settings.selectedSources.push(source);
            await this.plugin.saveSettings();
            this.display();
          }).open();
        })
      );

    const listEl = containerEl.createDiv('notion-sources-list');
    this.renderSourceList(listEl);
  }

  private renderSourceList(container: HTMLElement): void {
    container.empty();
    const { selectedSources } = this.plugin.settings;
    if (selectedSources.length === 0) {
      container.createEl('p', { text: 'No sources added yet.', cls: 'notion-empty-state' });
      return;
    }
    selectedSources.forEach((source, index) => {
      new Setting(container)
        .setName(`${source.type === 'database' ? '🗃 ' : '📄 '}${source.title}`)
        .addButton(btn =>
          btn.setButtonText('Remove').onClick(async () => {
            this.plugin.settings.selectedSources.splice(index, 1);
            await this.plugin.saveSettings();
            this.display();
          })
        );
    });
  }
}
```

- [ ] **Step 3: Verify build**

Run: `pnpm build`
Expected: success (main.ts stub doesn't import settings yet, that's fine).

- [ ] **Step 4: Commit**

```bash
git add src/settings.ts src/modals/AddSourceModal.ts
git commit -m "feat: add settings tab and add-source modal"
```

---

### Task 7: ArticleDetail Svelte Component

> **UI Design:** Use pencil MCP to read `design/plugin.pen` → frame `"Article Modal"` for pixel-accurate layout. Key elements: `mHdr` (header with back + title + badge + close), `mActionBar` (import/sync buttons + last-sync timestamp), `mMeta` (created/edited/word-count row), `mContent` (rendered body). Colors: `$accent` buttons, `$bg-surface` modal background.

**Files:**
- Create: `src/components/ArticleDetail.svelte`

- [ ] **Step 1: Create src/components/ArticleDetail.svelte**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import type { NotionPage } from '../types';
  import { NotionClient, getPageTitle } from '../api/notion';
  import { buildFrontMatter, convertBlocks } from '../converter/notion-to-md';
  import { Importer } from '../importer';

  export let pageId: string;
  export let plugin: any;
  export let onClose: (() => void) | null = null;

  let page: NotionPage | null = null;
  let markdownContent = '';
  let loading = true;
  let errorMsg = '';
  let importing = false;
  let isImported = false;
  let previewEl: HTMLElement;

  onMount(async () => {
    await loadContent();
  });

  async function loadContent() {
    loading = true;
    errorMsg = '';
    try {
      const client = new NotionClient(plugin.settings.apiKey);
      page = await client.getPage(pageId);
      const blocks = await client.getAllBlocks(pageId);
      markdownContent = convertBlocks(blocks);
      isImported = await checkIfImported(page.id);
    } catch (e) {
      errorMsg = 'Failed to load article. Check your API key and connection.';
    } finally {
      loading = false;
    }
  }

  async function renderMarkdown() {
    if (!previewEl || !markdownContent) return;
    const { MarkdownRenderer } = await import('obsidian');
    previewEl.innerHTML = '';
    await MarkdownRenderer.renderMarkdown(markdownContent, previewEl, '', null);
  }

  async function checkIfImported(notionId: string): Promise<boolean> {
    const folder = plugin.settings.importFolder;
    const files = plugin.app.vault.getFiles();
    for (const file of files) {
      if (!file.path.startsWith(folder) || file.extension !== 'md') continue;
      const content = await plugin.app.vault.read(file);
      if (content.includes(`notion_id: ${notionId}`)) return true;
    }
    return false;
  }

  async function handleImport() {
    if (!page) return;
    importing = true;
    try {
      const importer = new Importer(plugin.app, plugin.settings);
      await importer.importPage(page);
      isImported = true;
    } finally {
      importing = false;
    }
  }

  async function handleSync() {
    if (!page) return;
    importing = true;
    try {
      const importer = new Importer(plugin.app, plugin.settings);
      await importer.syncPage(page);
    } finally {
      importing = false;
    }
  }

  $: if (previewEl && markdownContent && !loading) renderMarkdown();
</script>

<div class="notion-article-detail">
  {#if loading}
    <p>Loading...</p>
  {:else if errorMsg}
    <p style="color: var(--text-error);">{errorMsg}</p>
  {:else if page}
    <div class="notion-detail-header">
      <h2>{getPageTitle(page)}</h2>
      <div class="notion-detail-meta">
        Created: {new Date(page.created_time).toLocaleDateString()} ·
        Updated: {new Date(page.last_edited_time).toLocaleDateString()}
      </div>
      <div class="notion-detail-actions">
        {#if !isImported}
          <button on:click={handleImport} disabled={importing}>
            {importing ? 'Importing…' : 'Import'}
          </button>
        {:else}
          <button on:click={handleSync} disabled={importing}>
            {importing ? 'Syncing…' : 'Sync Update'}
          </button>
        {/if}
        {#if onClose}
          <button on:click={onClose}>Close</button>
        {/if}
      </div>
    </div>
    <div class="notion-detail-content markdown-rendered" bind:this={previewEl}></div>
  {/if}
</div>
```

- [ ] **Step 2: Verify build**

Run: `pnpm build`
Expected: success.

- [ ] **Step 3: Commit**

```bash
git add src/components/ArticleDetail.svelte
git commit -m "feat: add ArticleDetail Svelte component"
```

---

### Task 8: ArticleList and Sidebar Svelte Components

> **UI Design:** Use pencil MCP to read `design/plugin.pen` → frame `"Sidebar Panel"` for pixel-accurate layout. Key elements: `sbHdr` (Notion title + refresh + menu icons), `sbList` (source entries), `sbItem2` shows expanded database state with search bar (`sbSearch`) + article rows (`art1/2/3`). Each article row: file icon, title, optional "已导入" badge, download/refresh icon button. `loadMore` row at bottom.

**Files:**
- Create: `src/components/ArticleList.svelte`
- Create: `src/components/Sidebar.svelte`

- [ ] **Step 1: Create src/components/ArticleList.svelte**

```svelte
<script lang="ts">
  import type { NotionSource, NotionObject, NotionPage } from '../types';
  import { NotionClient, getPageTitle } from '../api/notion';
  import { Importer } from '../importer';

  export let source: NotionSource;
  export let plugin: any;
  export let onSelect: (item: NotionObject) => void;

  let items: NotionObject[] = [];
  let hasMore = false;
  let cursor: string | null = null;
  let loading = false;
  let searchQuery = '';
  let searchTimeout: ReturnType<typeof setTimeout>;

  async function loadItems(reset = false) {
    if (loading) return;
    loading = true;
    if (reset) { items = []; cursor = null; }
    try {
      const client = new NotionClient(plugin.settings.apiKey);
      const result = source.type === 'database'
        ? await client.queryDatabase(source.id, cursor)
        : await client.getPageChildren(source.id, cursor);
      items = reset ? result.results : [...items, ...result.results];
      hasMore = result.has_more;
      cursor = result.next_cursor;
    } finally {
      loading = false;
    }
  }

  function handleSearchInput() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => loadItems(true), 300);
  }

  function getItemTitle(item: NotionObject): string {
    if (item.object === 'database') {
      return (item as any).title?.map((t: any) => t.plain_text).join('') || 'Untitled';
    }
    return getPageTitle(item as NotionPage);
  }

  function filteredItems() {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(i => getItemTitle(i).toLowerCase().includes(q));
  }

  async function quickImport(item: NotionObject) {
    try {
      const client = new NotionClient(plugin.settings.apiKey);
      const page = await client.getPage(item.id);
      const importer = new Importer(plugin.app, plugin.settings);
      await importer.importPage(page);
    } catch {
      const { Notice } = await import('obsidian');
      new Notice('Import failed. Check your settings.');
    }
  }

  loadItems(true);
</script>

<div class="notion-article-list">
  {#if source.type === 'database'}
    <input
      class="notion-search-input"
      type="text"
      placeholder="Search…"
      bind:value={searchQuery}
      on:input={handleSearchInput}
    />
  {/if}

  {#if loading && items.length === 0}
    <p class="notion-empty-state">Loading…</p>
  {:else if filteredItems().length === 0}
    <p class="notion-empty-state">No items found.</p>
  {:else}
    {#each filteredItems() as item (item.id)}
      <div class="notion-article-item">
        <span
          role="button"
          tabindex="0"
          on:click={() => onSelect(item)}
          on:keydown={e => e.key === 'Enter' && onSelect(item)}
        >📝 {getItemTitle(item)}</span>
        <button
          class="notion-import-btn"
          title="Quick import"
          on:click|stopPropagation={() => quickImport(item)}
        >↓</button>
      </div>
    {/each}
    {#if hasMore && !searchQuery}
      <div
        class="notion-load-more"
        role="button"
        tabindex="0"
        on:click={() => loadItems(false)}
        on:keydown={e => e.key === 'Enter' && loadItems(false)}
      >Load more ({items.length} loaded)</div>
    {/if}
  {/if}
</div>
```

- [ ] **Step 2: Create src/components/Sidebar.svelte**

```svelte
<script lang="ts">
  import type { NotionSource, NotionObject } from '../types';
  import ArticleList from './ArticleList.svelte';

  export let plugin: any;

  $: sources = plugin.settings.selectedSources as NotionSource[];

  let expanded = new Set<string>();

  function toggleExpand(id: string) {
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    expanded = new Set(expanded);
  }

  function handleSelect(item: NotionObject) {
    plugin.openArticleModal(item.id);
  }
</script>

<div class="notion-sidebar">
  {#if sources.length === 0}
    <p class="notion-empty-state">
      No sources configured.<br />Add pages or databases in Settings → Notion Importer.
    </p>
  {:else}
    {#each sources as source (source.id)}
      <div class="notion-source-entry">
        <div
          class="notion-source-header"
          role="button"
          tabindex="0"
          on:click={() => toggleExpand(source.id)}
          on:keydown={e => e.key === 'Enter' && toggleExpand(source.id)}
        >
          <span>{expanded.has(source.id) ? '▾' : '▸'}</span>
          <span>{source.type === 'database' ? '🗃 ' : '📄 '}{source.title}</span>
        </div>
        {#if expanded.has(source.id)}
          <ArticleList {source} {plugin} onSelect={handleSelect} />
        {/if}
      </div>
    {/each}
  {/if}
</div>
```

- [ ] **Step 3: Verify build**

Run: `pnpm build`
Expected: success.

- [ ] **Step 4: Commit**

```bash
git add src/components/ArticleList.svelte src/components/Sidebar.svelte
git commit -m "feat: add ArticleList and Sidebar Svelte components"
```

---

### Task 9: Obsidian Views and Modals

**Files:**
- Create: `src/views/SidebarView.ts`
- Create: `src/modals/ArticleModal.ts`

- [ ] **Step 1: Create src/views/SidebarView.ts**

```typescript
import { ItemView, WorkspaceLeaf } from 'obsidian';
import type NotionImporterPlugin from '../main';
import Sidebar from '../components/Sidebar.svelte';

export const SIDEBAR_VIEW_TYPE = 'notion-importer-sidebar';

export class SidebarView extends ItemView {
  private plugin: NotionImporterPlugin;
  private component: Sidebar | null = null;

  constructor(leaf: WorkspaceLeaf, plugin: NotionImporterPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string { return SIDEBAR_VIEW_TYPE; }
  getDisplayText(): string { return 'Notion'; }
  getIcon(): string { return 'book-open'; }

  async onOpen(): Promise<void> {
    this.component = new Sidebar({
      target: this.contentEl,
      props: { plugin: this.plugin },
    });
  }

  async onClose(): Promise<void> {
    this.component?.$destroy();
    this.component = null;
  }

  refresh(): void {
    this.component?.$set({ plugin: this.plugin });
  }
}
```

- [ ] **Step 2: Create src/modals/ArticleModal.ts**

```typescript
import { App, Modal } from 'obsidian';
import type NotionImporterPlugin from '../main';
import ArticleDetail from '../components/ArticleDetail.svelte';

export class ArticleModal extends Modal {
  private plugin: NotionImporterPlugin;
  private pageId: string;
  private component: ArticleDetail | null = null;

  constructor(app: App, plugin: NotionImporterPlugin, pageId: string) {
    super(app);
    this.plugin = plugin;
    this.pageId = pageId;
  }

  onOpen(): void {
    this.modalEl.style.width = '780px';
    this.modalEl.style.maxHeight = '80vh';
    this.contentEl.style.overflowY = 'auto';
    this.component = new ArticleDetail({
      target: this.contentEl,
      props: { pageId: this.pageId, plugin: this.plugin, onClose: () => this.close() },
    });
  }

  onClose(): void {
    this.component?.$destroy();
    this.component = null;
    this.contentEl.empty();
  }
}
```

- [ ] **Step 3: Verify build**

Run: `pnpm build`
Expected: success.

- [ ] **Step 4: Commit**

```bash
git add src/views/SidebarView.ts src/modals/ArticleModal.ts
git commit -m "feat: add SidebarView and ArticleModal Obsidian containers"
```

---

### Task 10: Main Plugin Entry

**Files:**
- Modify: `src/main.ts`

- [ ] **Step 1: Replace src/main.ts with full implementation**

```typescript
import { Plugin, WorkspaceLeaf } from 'obsidian';
import { DEFAULT_SETTINGS, NotionImporterSettingTab } from './settings';
import type { NotionImporterSettings } from './types';
import { SidebarView, SIDEBAR_VIEW_TYPE } from './views/SidebarView';
import { ArticleModal } from './modals/ArticleModal';

export default class NotionImporterPlugin extends Plugin {
  settings: NotionImporterSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(SIDEBAR_VIEW_TYPE, leaf => new SidebarView(leaf, this));

    this.addRibbonIcon('book-open', 'Open Notion Sidebar', () => {
      this.activateSidebarView();
    });

    this.addCommand({
      id: 'open-notion-sidebar',
      name: 'Open Notion Sidebar',
      callback: () => this.activateSidebarView(),
    });

    this.addSettingTab(new NotionImporterSettingTab(this.app, this));
  }

  async onunload(): Promise<void> {
    this.app.workspace.detachLeavesOfType(SIDEBAR_VIEW_TYPE);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshSidebar();
  }

  openArticleModal(pageId: string): void {
    new ArticleModal(this.app, this, pageId).open();
  }

  private async activateSidebarView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(SIDEBAR_VIEW_TYPE);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getLeftLeaf(false) as WorkspaceLeaf;
    await leaf.setViewState({ type: SIDEBAR_VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  private refreshSidebar(): void {
    this.app.workspace.getLeavesOfType(SIDEBAR_VIEW_TYPE).forEach(leaf => {
      (leaf.view as SidebarView).refresh();
    });
  }
}
```

- [ ] **Step 2: Final build**

Run: `pnpm build`
Expected: `main.js` created in project root, no errors.

- [ ] **Step 3: Run all tests**

Run: `pnpm test`
Expected: all tests pass (27+ tests across 2 suites).

- [ ] **Step 4: Commit**

```bash
git add src/main.ts
git commit -m "feat: wire up main plugin entry point — MVP complete"
```

---

### Task 11: Manual Testing in Obsidian

This task cannot be automated. Install and test the plugin in a real Obsidian vault.

- [ ] **Step 1: Copy plugin files to vault**

Copy `main.js`, `manifest.json`, and `styles.css` to:
`{your-vault}/.obsidian/plugins/obsidian-notion-importer/`

- [ ] **Step 2: Enable plugin**

Obsidian → Settings → Community Plugins → toggle on "Notion Importer".

- [ ] **Step 3: Configure API Key**

1. Settings → Notion Importer
2. Enter your Notion Integration API Key
3. Click "Verify" → expect "✓ Notion API key is valid" notice

- [ ] **Step 4: Add sources**

1. Click "Add Source"
2. Search returns your accessible pages and databases
3. Select one Page and one Database → both appear in source list

- [ ] **Step 5: Test sidebar**

1. Click book icon in ribbon → sidebar opens in left panel
2. Click a Page entry → expands, shows up to 20 child articles
3. Click a Database entry → expands, shows articles with search box
4. Type in the search box → list filters after 300ms (client-side)
5. Click "Load more" → next 20 items load and append

- [ ] **Step 6: Test article detail modal**

1. Click any article → ArticleModal opens
2. Title, creation/edit dates visible
3. Article body rendered as Markdown
4. "Import" button visible for unimported article

- [ ] **Step 7: Test import and sync**

1. Click "Import" → notice "Imported: {title}", file appears in vault under `Notion/`
2. Open the created file → front matter contains `notion_id`, `notion_url`, `synced_at`
3. Re-open same article in modal → "Sync Update" button replaces "Import"
4. Click "Sync Update" → file content and `synced_at` updated

- [ ] **Step 8: Test quick import from sidebar**

1. Hover over article row in sidebar → small ↓ button appears
2. Click ↓ → article imported without opening modal

---

### Task 12: Bug Fixes — Sidebar Article List Empty ✅ DONE (fixed in commit 23c1989)

> **Context:** After expanding a page-type source in the sidebar, no articles appear. Two root causes identified.

**Root Cause A — Wrong API endpoint for page sources:**
`getPageChildren` calls `/blocks/{id}/children` which returns **block objects** (`object: 'block'`), not `NotionPage` objects. Child pages appear as blocks with `type: 'child_page'` and have no `properties` field — so `getPageTitle()` returns `'Untitled'` for all of them. The correct approach is to filter for `type: 'child_page'` blocks and map them to minimal page-like objects for display (or call `/pages/{block.id}` for each to get full metadata).

**Root Cause B — Silent error swallowing in `loadItems`:**
The `catch {}` block discards errors silently, so any API failure (bad permissions, network error) causes the list to appear empty with no feedback to the user. Must surface errors.

**Files:**
- Modify: `src/components/ArticleList.svelte`
- Modify: `src/api/notion.ts` (add `getChildPages` method)

- [ ] **Step 1: Add `getChildPages` to `src/api/notion.ts`**

This method fetches `/blocks/{id}/children`, filters for `child_page` type blocks, and returns minimal page objects compatible with the existing display logic.

```typescript
// Add to NotionClient class
async getChildPages(pageId: string, cursor?: string | null): Promise<NotionListResult<NotionPage>> {
  let url = `${BASE_URL}/blocks/${pageId}/children?page_size=${PAGE_SIZE}`;
  if (cursor) url += `&start_cursor=${cursor}`;
  const res = await requestUrl({ url, method: 'GET', headers: this.headers });
  const data = res.json as NotionListResult<{ id: string; type: string; child_page?: { title: string }; has_children: boolean }>;
  const pages: NotionPage[] = data.results
    .filter(b => b.type === 'child_page')
    .map(b => ({
      id: b.id,
      object: 'page' as const,
      url: `https://notion.so/${b.id.replace(/-/g, '')}`,
      created_time: '',
      last_edited_time: '',
      parent: { type: 'page_id', page_id: pageId },
      properties: {
        title: { type: 'title', title: [{ plain_text: b.child_page?.title || 'Untitled' }] },
      },
    }));
  return {
    results: pages,
    has_more: data.has_more,
    next_cursor: data.next_cursor,
  };
}
```

- [ ] **Step 2: Run existing tests to confirm they still pass**

Run: `pnpm test`
Expected: 32 tests PASS.

- [ ] **Step 3: Update `ArticleList.svelte` — use `getChildPages` for page sources, surface errors**

In `loadItems`, replace `client.getPageChildren` with `client.getChildPages` for page-type sources, and add `errorMsg` state that shows in the template:

```svelte
<script lang="ts">
  import { Notice } from 'obsidian';
  import type { NotionSource, NotionObject, NotionPage } from '../types';
  import { NotionClient, getPageTitle } from '../api/notion';
  import { Importer } from '../importer';

  export let source: NotionSource;
  export let plugin: Record<string, unknown>;
  export let onSelect: (item: NotionObject) => void;

  let items: NotionObject[] = [];
  let hasMore = false;
  let cursor: string | null = null;
  let loading = false;
  let errorMsg = '';
  let searchQuery = '';
  let searchTimeout: ReturnType<typeof setTimeout>;

  async function loadItems(reset = false) {
    if (loading) return;
    loading = true;
    errorMsg = '';
    if (reset) { items = []; cursor = null; }
    try {
      const client = new NotionClient((plugin.settings as { apiKey: string }).apiKey);
      const result = source.type === 'database'
        ? await client.queryDatabase(source.id, cursor)
        : await client.getChildPages(source.id, cursor);
      items = reset ? result.results : [...items, ...result.results];
      hasMore = result.has_more;
      cursor = result.next_cursor;
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : 'Failed to load items. Check API key and permissions.';
    } finally {
      loading = false;
    }
  }

  // ... rest of helpers unchanged ...

  loadItems(true);
</script>

<div class="notion-article-list">
  {#if source.type === 'database'}
    <input ... />
  {/if}

  {#if errorMsg}
    <p class="notion-empty-state" style="color: var(--text-error);">{errorMsg}</p>
  {:else if loading && items.length === 0}
    <p class="notion-empty-state">Loading…</p>
  {:else if filteredItems().length === 0}
    <p class="notion-empty-state">No items found.</p>
  {:else}
    {#each filteredItems() as item (item.id)}
      ...
    {/each}
  {/if}
</div>
```

- [ ] **Step 4: Build**

Run: `pnpm build`
Expected: `main.js` created, no errors.

- [ ] **Step 5: Commit**

```bash
git add src/api/notion.ts src/components/ArticleList.svelte
git commit -m "fix: use getChildPages for page sources, surface API errors in sidebar"
```

- [ ] **Step 6: Re-test in Obsidian**

1. Copy updated `main.js` and `styles.css` to vault plugin folder, reload plugin
2. Expand a page-type source → should show child page titles
3. If API call fails → should show error message (not blank)
4. Expand a database-type source → still works as before
