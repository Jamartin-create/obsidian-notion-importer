# Feature Plan: Notion Databases to Obsidian Bases and Richer Block Conversion

## Branch

- `feat/bases-and-block-conversion`

## Goals

1. Convert Notion database entries into Obsidian notes with structured frontmatter that Obsidian Bases can index directly.
2. Expand the Notion block converter so imported notes preserve more page structure and become meaningfully usable after import.

## Current State

### Database import gaps

- `src/importer.ts` imports a page as frontmatter plus Markdown body.
- Existing frontmatter only stores `notion_id`, `notion_url`, and `synced_at`.
- `src/api/notion.ts` returns generic `properties` objects, but there is no normalization layer that maps Notion property types into YAML-safe frontmatter values.
- There is no notion of database schema, base view output, or a stable strategy for storing imported database rows in a way that Obsidian Bases can query cleanly.

### Block conversion gaps

- `src/converter/notion-to-md.ts` supports only paragraph, headings, simple lists, to-do, code, quote, divider, and image.
- Nested children are not expanded even though `NotionBlock` exposes `has_children`.
- Rich text formatting ignores links, underline, equations, mentions, and annotations ordering edge cases.
- Unsupported blocks are flattened to placeholders, which causes major information loss for toggles, callouts, tables, bookmarks, embeds, and synced block content.

## Scope

### In scope

- Frontmatter mapping for common Notion database property types.
- Stable file layout for database rows imported into the vault.
- Optional generation of `.base` files or equivalent saved metadata that makes imported folders immediately usable in Obsidian Bases.
- Recursive block conversion for common nested structures.
- Test coverage for property mapping and new block types.

### Out of scope for first pass

- Two-way sync back to Notion.
- Full fidelity support for every Notion block and property type.
- Asset downloading and local attachment storage.
- Real-time watchers or background scheduled sync.

## Implementation Plan

### Phase 1: Define a normalized Notion model

- Extend `src/types.ts` with explicit property variants for the Notion types we care about first:
  - `title`
  - `rich_text`
  - `number`
  - `select`
  - `multi_select`
  - `status`
  - `checkbox`
  - `url`
  - `email`
  - `phone_number`
  - `date`
  - `people`
  - `files`
  - `relation`
  - `formula`
  - `created_time`
  - `last_edited_time`
- Add normalized helper types for frontmatter-safe values such as string, number, boolean, string array, ISO date, and nested metadata objects where needed.
- Keep the raw Notion shape available where lossy conversion would otherwise block future enhancements.

### Phase 2: Add property normalization for Bases

- Introduce a mapper module, likely `src/converter/notion-properties.ts`, with functions such as:
  - `normalizePageProperties(page)`
  - `toFrontmatterValue(property)`
  - `buildDatabaseFrontmatter(page, metadata)`
- Map Notion properties into YAML-safe values that Obsidian Bases can read consistently.
- Preserve source metadata in reserved keys, for example:
  - `notion_id`
  - `notion_url`
  - `notion_database_id`
  - `notion_last_edited_time`
  - `synced_at`
- Decide and document naming rules for collisions between reserved keys and Notion property names.
  - Recommended rule: store user properties under sanitized field names and prefix internal fields with `notion_`.
- Sanitize frontmatter keys for Obsidian compatibility:
  - lowercase
  - spaces to `_`
  - strip unsafe punctuation
  - stable collision handling

### Phase 3: Design the Bases-oriented import layout

- Keep page import behavior for standalone pages unchanged as much as possible.
- For pages whose parent is a Notion database:
  - import them into a deterministic folder, for example `Notion/<database-name>/`
  - emit richer frontmatter derived from database properties
  - keep filename resolution stable even if the title changes
- Evaluate whether to add a companion `.base` file per imported database:
  - if yes, generate one adjacent to the imported folder with sensible default visible fields and sorting
  - if no, at minimum document the folder/frontmatter contract so the user can create a Base view immediately
- Add an importer mode boundary in `src/importer.ts`:
  - `importPage(page)` remains the orchestration entrypoint
  - internals branch into page metadata collection, frontmatter generation, and body generation

### Phase 4: Expand block conversion depth

- Refactor `src/converter/notion-to-md.ts` into a recursive renderer instead of a flat `map(convertBlock).join('')`.
- Add support for the next highest-value blocks:
  - `toggle`
  - `callout`
  - `bookmark`
  - `embed`
  - `video`
  - `file`
  - `pdf`
  - `child_page`
  - `table_of_contents`
  - `equation`
  - `table`
  - `table_row`
  - `column_list`
  - `column`
  - `synced_block`
- Add nested rendering for blocks with `has_children`:
  - bulleted lists
  - numbered lists
  - to-do items
  - toggles
  - child container blocks
- Improve rich text handling:
  - render links with Markdown syntax
  - support underline with HTML fallback if needed
  - preserve combined annotations in a deterministic order
  - render mentions and equations with readable fallbacks

### Phase 5: Fetch nested content explicitly

- The current `getAllBlocks(blockId)` only fetches one level of children.
- Add a recursive fetch helper in `src/api/notion.ts` that hydrates nested children when `has_children` is true.
- Ensure this is bounded and explicit:
  - one helper for shallow list retrieval
  - one helper for recursive tree retrieval used by imports
- Update importer flow to call the recursive variant for note conversion.

### Phase 6: Test strategy

- Expand `tests/converter/notion-to-md.test.ts` with cases for:
  - nested lists
  - toggles with children
  - callouts
  - bookmarks and embeds
  - table rendering
  - linked rich text
  - unsupported block fallback after refactor
- Add new tests for property mapping, likely `tests/converter/notion-properties.test.ts`, covering:
  - scalar properties
  - multi-value properties
  - empty and null properties
  - key sanitization
  - reserved key collision handling
- Extend `tests/api/notion.test.ts` to cover:
  - recursive child fetching
  - database query normalization
  - page property handling
- Add importer tests around file path resolution and database-row frontmatter output.

## Suggested Delivery Order

1. Introduce typed property normalization and tests.
2. Wire normalized frontmatter into `Importer`.
3. Add recursive block fetching.
4. Refactor block renderer to recursive traversal.
5. Add high-value block types one batch at a time.
6. Optionally generate `.base` files once the frontmatter contract is stable.

## Risks and Decisions

### `.base` file format stability

- If Obsidian Bases stores view definitions in a format that is still evolving, generating `.base` files may become brittle.
- Recommended approach: implement frontmatter-first support now, and gate `.base` generation behind a small isolated writer module so it can be dropped or revised independently.

### Property fidelity vs. YAML simplicity

- Some Notion property types do not map cleanly to primitive YAML values.
- Recommended approach: prefer simple Base-friendly values first, and only include richer nested metadata when there is a clear benefit.

### Import idempotency

- If filenames depend only on titles, database row renames can create duplicates over time.
- Recommended approach: use `notion_id` for sync identity as today, and consider appending a short id suffix for all database-row files to keep paths stable.

## Concrete File Touch Points

- `src/types.ts`
- `src/api/notion.ts`
- `src/importer.ts`
- `src/converter/notion-to-md.ts`
- `tests/converter/notion-to-md.test.ts`
- `tests/api/notion.test.ts`
- `tests/importer.test.ts` or equivalent new test file
- `tests/converter/notion-properties.test.ts`

## Definition of Done

- Importing a Notion database row produces a Markdown file with Base-friendly frontmatter.
- Imported database folders can be filtered and grouped in Obsidian Bases without manual frontmatter cleanup.
- Nested and high-value block types render as usable Markdown rather than placeholders in the common cases.
- Sync preserves `notion_id` identity and updates existing files in place.
- New behavior is covered by automated tests.
