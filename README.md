# Notion Importer

Browse Notion pages and databases inside Obsidian, then import selected pages into your vault as Markdown.

中文说明见 [README.zh-CN.md](./README.zh-CN.md).

## 1. Plugin Overview

Notion Importer is an Obsidian plugin for teams or individuals who write in Notion but want to archive, sync, and continue editing content in Obsidian.

Core workflow:

- Connect to Notion with an integration token
- Add one or more Notion pages or databases as sidebar sources
- Browse source content from a custom Obsidian sidebar
- Preview page content before import
- Import pages into your vault as Markdown
- Sync imported pages later by matching `notion_id` in frontmatter

For database-backed pages, the plugin also creates:

- a `.base` file in the import root
- a dedicated folder under `Notion/source/<Database Name>/`

Imported notes include frontmatter like:

```yaml
---
notion_id: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
notion_url: https://www.notion.so/...
synced_at: 2026-04-21T12:34:56.000Z
---
```

## 2. Installation

### Requirements

- Obsidian `>= 0.15.0`
- A valid Notion integration token
- The target Notion pages or databases must be shared with that integration

### Install from Obsidian Community Plugins

If this plugin is published to the Obsidian Community Plugins directory:

1. Open **Settings → Community plugins**
2. Disable **Restricted mode**
3. Search for `Notion Importer`
4. Install and enable the plugin

### Manual Installation

For local development or manual installation:

1. Run `pnpm install`
2. Run `pnpm build`
3. Copy `main.js`, `manifest.json`, and `styles.css` to:
   `.obsidian/plugins/obsidian-notion-importer/`
4. Open **Settings → Community plugins**
5. Disable **Restricted mode** if needed
6. Enable **Notion Importer**

## 3. Features

- **Notion connection**
  Use a Notion integration token and verify it directly from the settings tab.
- **Source management**
  Search and add Notion pages or databases as sidebar sources.
- **Sidebar browsing**
  Open a dedicated Obsidian sidebar and browse configured sources without leaving your vault.
- **Markdown preview**
  Preview converted page content before importing.
- **Page import**
  Import a Notion page into your configured vault folder as a Markdown file.
- **Page sync**
  Re-sync a previously imported page by locating an existing file with the same `notion_id`.
- **Database-aware import**
  When a page belongs to a Notion database, the plugin creates a related `.base` file and stores notes in a database-specific folder.
- **Request caching**
  Sidebar source results are cached for 5 minutes to reduce repeated Notion API requests.
- **Debug logging**
  Optional logs can be printed in the Obsidian developer console.

### Supported Commands and Entry Points

- Ribbon icon: `Open Notion Sidebar`
- Command palette command: `Open Notion Sidebar`

### Supported Block Types

Current Markdown conversion supports:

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

Unsupported Notion blocks are rendered as:

```md
> [unsupported block: block_type]
```

## 4. Configuration

Open **Settings → Notion Importer** and configure:

- `Notion API Key`
  Your Notion integration token. The UI provides a `Verify` button to test connectivity.
- `Import Folder`
  The vault folder where imported Markdown files are stored. Default: `Notion`
- `Enable Logging`
  Prints plugin debug logs to the Obsidian developer console.
- `Notion Sources`
  The list of Notion pages and databases shown in the sidebar.

### Default Behavior

- Imported files are saved under the configured import folder
- Sync updates the existing file in place when the same `notion_id` is found
- Database pages are grouped into `source/<Database Name>/`
- File names are generated from the Notion page title
- An ID suffix is appended when needed to avoid name collisions

## 5. Usage Examples

### Example: Import a single Notion page

1. Add your API key in plugin settings
2. Add a Notion page as a source
3. Run `Open Notion Sidebar`
4. Select the page and preview it
5. Click `Import`

### Example: Sync an existing imported page

1. Open the sidebar
2. Open a page that was already imported before
3. Click `Sync Update`
4. The plugin updates the existing Markdown file by matching `notion_id`

### Example: Use a Notion database as a content source

1. Add a Notion database as a source
2. Expand it in the sidebar
3. Import pages from that database
4. The plugin creates:
   - `<Import Folder>/<Database Name>.base`
   - `<Import Folder>/source/<Database Name>/PageName_xxxxxxxx.md`

## 6. Development and Contributing

### Local Development

Install dependencies:

```bash
pnpm install
```

Start development build:

```bash
pnpm dev
```

Create a production build:

```bash
pnpm build
```

Run tests:

```bash
pnpm test
```

### Project Structure

```text
src/
  api/          Notion API client and Obsidian transport adapter
  components/   Svelte sidebar UI
  converter/    Notion block and property to Markdown/frontmatter conversion
  modals/       Obsidian modal dialogs
  tools/        Logger utilities
  views/        Custom Obsidian sidebar view
  importer.ts   Import and sync logic
  main.ts       Plugin entrypoint
  settings.ts   Plugin settings tab
```

### Contribution Notes

- Open an issue for bugs, feature requests, or converter gaps
- Submit a pull request with a focused change set
- Include or update tests when changing import, sync, or conversion behavior

### Tech Stack

- TypeScript
- Svelte
- Rollup
- Jest
- `@notionhq/client`

## 7. Changelog

Recent versions from [versions.json](./versions.json):

- `1.0.1`
  Maintains support for Obsidian `0.15.0`
- `1.0.0`
  Initial public plugin version targeting Obsidian `0.15.0`

For larger future releases, consider moving release notes into a dedicated `CHANGELOG.md`.

## 8. License

This project is licensed under the [MIT License](./LICENSE).

## 9. Acknowledgements and Related Resources

- Built for [Obsidian](https://obsidian.md/)
- Uses the official [`@notionhq/client`](https://github.com/makenotion/notion-sdk-js)
- Inspired by workflows that combine Notion as a source system and Obsidian as a local Markdown knowledge base
