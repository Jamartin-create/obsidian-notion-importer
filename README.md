# Notion Importer

An Obsidian plugin for browsing Notion content and importing selected pages into your vault as Markdown.

中文说明见 [README.zh-CN.md](./README.zh-CN.md).

## Features

- Connect to Notion with an integration token
- Search and add Notion pages or databases as sidebar sources
- Browse source content from an Obsidian sidebar
- Import a Notion page into your vault as Markdown
- Sync an already imported page by matching `notion_id` in frontmatter
- Cache sidebar source results for 5 minutes to reduce repeated API requests
- Optional debug logging in the Obsidian developer console

## How It Works

Imported notes are saved into the configured vault folder, which defaults to `Notion/`.

Each imported file includes frontmatter like this:

```yaml
---
notion_id: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
notion_url: https://www.notion.so/...
synced_at: 2026-04-21T12:34:56.000Z
---
```

When you sync a page again, the plugin looks for an existing Markdown file in the import folder containing the same `notion_id`, then updates that file in place.

## Supported Block Types

The current Markdown converter supports:

- Paragraph
- Heading 1 / 2 / 3
- Bulleted list item
- Numbered list item
- To-do
- Code block
- Quote
- Divider
- Image

Unsupported Notion blocks are rendered as a Markdown quote placeholder:

```md
> [unsupported block: block_type]
```

## Requirements

- Obsidian `>= 0.15.0`
- A Notion integration token
- The relevant Notion pages or databases must be shared with that integration

## Setup

### 1. Create a Notion integration

1. Open the Notion integrations page.
2. Create an internal integration.
3. Copy the integration token. It should start with `secret_`.
4. Share the pages or databases you want to import with that integration.

### 2. Install the plugin in Obsidian

For local development or manual installation:

1. Build the plugin.
2. Copy `main.js`, `manifest.json`, and `styles.css` into:
   `.obsidian/plugins/obsidian-notion-importer/`
3. Enable **Notion Importer** in Obsidian community plugins.

### 3. Configure the plugin

Open **Settings -> Notion Importer** and configure:

- `Notion API Key`: your Notion integration token
- `Import Folder`: where imported Markdown files should be stored
- `Enable Logging`: enables debug logs in the developer console
- `Notion Sources`: pages and databases shown in the sidebar

After entering the API key, use the `Verify` button to test the connection.

## Usage

1. Open the Notion sidebar from the ribbon icon or the `Open Notion Sidebar` command.
2. Add one or more Notion sources in plugin settings.
3. Browse pages from the sidebar.
4. Import or sync a page into your vault.

## Development

### Install dependencies

```bash
pnpm install
```

### Start development build

```bash
pnpm dev
```

### Production build

```bash
pnpm build
```

### Run tests

```bash
pnpm test
```

## Project Structure

```text
src/
  api/          Notion API client and Obsidian transport adapter
  components/   Svelte sidebar UI
  converter/    Notion block to Markdown conversion
  modals/       Obsidian modal dialogs
  tools/        Logger utilities
  views/        Custom Obsidian sidebar view
  importer.ts   File import and sync logic
  main.ts       Plugin entrypoint
  settings.ts   Plugin settings tab
```

## Known Limitations

- Only a subset of Notion block types are converted to Markdown
- Nested block structures are not fully expanded by the current converter
- Sync matches files by reading Markdown content in the import folder, which may become slower with a large number of imported files
- File names are generated from page titles, with an ID suffix added only when a collision occurs

## Tech Stack

- TypeScript
- Svelte
- Rollup
- Jest
- `@notionhq/client`

## License

Add a license section here if this repository is intended to be distributed publicly.
