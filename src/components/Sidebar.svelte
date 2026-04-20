<script lang="ts">
  import type { NotionSource, NotionObject } from '../types';
  import ArticleList from './ArticleList.svelte';

  export let plugin: Record<string, unknown>;

  $: sources = ((plugin?.settings as { selectedSources?: NotionSource[] })?.selectedSources) ?? [];

  let expanded = new Set<string>();

  function toggleExpand(id: string) {
    if (expanded.has(id)) expanded.delete(id);
    else expanded.add(id);
    expanded = new Set(expanded);
  }

  function handleSelect(item: NotionObject) {
    (plugin as { openArticleModal: (id: string) => void }).openArticleModal(item.id);
  }
</script>

<div class="notion-sidebar">
  <div class="notion-sidebar-body">
    {#if !sources || sources.length === 0}
      <p class="notion-empty-state">
        No sources configured.<br />Add pages or databases in<br />Settings → Notion Importer.
      </p>
    {:else}
      {#each sources as source (source.id)}
        <div class="notion-source-entry">
          <div
            class="notion-source-header {expanded.has(source.id) ? 'is-expanded' : ''}"
            role="button"
            tabindex="0"
            on:click={() => toggleExpand(source.id)}
            on:keydown={e => e.key === 'Enter' && toggleExpand(source.id)}
          >
            <span class="ni-chevron">▸</span>
            <span>{source.type === 'database' ? '🗃 ' : '📄 '}{source.title}</span>
          </div>
          {#if expanded.has(source.id)}
            <ArticleList {source} {plugin} onSelect={handleSelect} />
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>
