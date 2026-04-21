<script lang="ts">
  import { Notice } from 'obsidian';
  import type NotionImporterPlugin from '../main';
  import type { NotionSource, NotionObject, NotionPage } from '../types';
  import { NotionClient, getPageTitle } from '../api/notion';
  import { Importer } from '../importer';
  import { createLogger } from '../tools/logger';

  export let source: NotionSource;
  export let plugin: NotionImporterPlugin;
  export let onSelect: (item: NotionObject) => void;

  const logger = createLogger('sidebar-list');

  let items: NotionObject[] = [];
  let hasMore = false;
  let cursor: string | null = null;
  let loading = false;
  let errorMsg = '';
  let searchQuery = '';
  let searchTimeout: ReturnType<typeof setTimeout>;

  async function loadItems(reset = false) {
    if (loading) return;
    try {
      loading = true;
      errorMsg = '';
      if (reset) { items = []; cursor = null; }
      const cacheKey = `${source.type}:${source.id}:${cursor ?? 'root'}`;
      const cached = plugin.getCachedSourceItems(cacheKey);
      if (cached) {
        const cachedItems = Array.isArray(cached.results) ? cached.results : [];
        items = reset ? cachedItems : [...items, ...cachedItems];
        hasMore = cached.has_more ?? false;
        cursor = cached.next_cursor ?? null;
        return;
      }
      const apiKey = plugin.settings.apiKey ?? '';
      const client = new NotionClient(apiKey);
      const result = source.type === 'database'
        ? await client.queryDatabase(source.id, cursor)
        : await client.getChildPages(source.id, cursor);
      plugin.setCachedSourceItems(cacheKey, result);
      const newItems = Array.isArray(result?.results) ? result.results : [];
      items = reset ? newItems : [...items, ...newItems];
      hasMore = result?.has_more ?? false;
      cursor = result?.next_cursor ?? null;
    } catch (e) {
      const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : null;
      errorMsg = msg || 'Failed to load. Check API key and permissions.';
      logger.error('loadItems failed', e);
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
    const list = Array.isArray(items) ? items : [];
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(i => getItemTitle(i).toLowerCase().includes(q));
  }

  async function quickImport(item: NotionObject) {
    try {
      const client = new NotionClient(plugin.settings.apiKey);
      const page = await client.getPage(item.id);
      const importer = new Importer(plugin.app, plugin.settings);
      await importer.importPage(page);
    } catch {
      new Notice('Import failed. Check your settings.');
    }
  }

  loadItems(true).catch(e => logger.error('initial loadItems failed', e));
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
