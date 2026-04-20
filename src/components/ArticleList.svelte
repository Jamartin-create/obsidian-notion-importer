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
      console.log(`[NotionImporter] Loaded ${items.length} items for source "${source.title}" (${source.type})`);
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : 'Failed to load. Check API key and permissions.';
      console.error('[NotionImporter] loadItems error:', e);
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
      return (item as unknown as { title?: Array<{ plain_text: string }> }).title
        ?.map((t) => t.plain_text).join('') || 'Untitled';
    }
    return getPageTitle(item as NotionPage);
  }

  function filteredItems(): NotionObject[] {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase();
    return items.filter(i => getItemTitle(i).toLowerCase().includes(q));
  }

  async function quickImport(item: NotionObject) {
    try {
      const client = new NotionClient((plugin.settings as { apiKey: string }).apiKey);
      const page = await client.getPage(item.id);
      const importer = new Importer(plugin.app as never, plugin.settings as never);
      await importer.importPage(page);
    } catch {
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

  {#if errorMsg}
    <p class="notion-empty-state" style="color: var(--text-error);">{errorMsg}</p>
  {:else if loading && items.length === 0}
    <p class="notion-empty-state">Loading…</p>
  {:else if filteredItems().length === 0}
    <p class="notion-empty-state">No items found.</p>
  {:else}
    {#each filteredItems() as item (item.id)}
      <div class="notion-article-item">
        <span
          class="notion-article-item-title"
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
