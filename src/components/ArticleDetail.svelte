<script lang="ts">
  import { onMount } from 'svelte';
  import { MarkdownRenderer } from 'obsidian';
  import type { NotionPage } from '../types';
  import { NotionClient, getPageTitle } from '../api/notion';
  import { convertBlocks } from '../converter/notion-to-md';
  import { Importer } from '../importer';

  export let pageId: string;
  export let plugin: Record<string, unknown>;
  export let onClose: (() => void) | null = null;

  let page: NotionPage | null = null;
  let markdownContent = '';
  let loading = true;
  let errorMsg = '';
  let importing = false;
  let isImported = false;
  let lastSynced = '';
  let previewEl: HTMLElement;

  onMount(async () => {
    await loadContent();
  });

  async function loadContent() {
    loading = true;
    errorMsg = '';
    try {
      const client = new NotionClient((plugin.settings as { apiKey: string }).apiKey);
      page = await client.getPage(pageId);
      const blocks = await client.getAllBlocks(pageId);
      markdownContent = convertBlocks(blocks);
      const found = await checkIfImported(page.id);
      isImported = found.exists;
      lastSynced = found.syncedAt;
    } catch {
      errorMsg = 'Failed to load article. Check your API key and connection.';
    } finally {
      loading = false;
    }
  }

  async function renderMarkdown() {
    if (!previewEl || !markdownContent) return;
    previewEl.innerHTML = '';
    await MarkdownRenderer.renderMarkdown(markdownContent, previewEl, '', null as never);
  }

  async function checkIfImported(notionId: string): Promise<{ exists: boolean; syncedAt: string }> {
    const settings = plugin.settings as { importFolder: string };
    const app = plugin.app as { vault: { getFiles: () => Array<{ path: string; extension: string }>; read: (f: unknown) => Promise<string> } };
    const files = app.vault.getFiles();
    for (const file of files) {
      if (!file.path.startsWith(settings.importFolder) || file.extension !== 'md') continue;
      const content = await app.vault.read(file);
      if (content.includes(`notion_id: ${notionId}`)) {
        const match = content.match(/synced_at: (.+)/);
        return { exists: true, syncedAt: match ? match[1].trim() : '' };
      }
    }
    return { exists: false, syncedAt: '' };
  }

  async function handleImport() {
    if (!page) return;
    importing = true;
    try {
      const importer = new Importer(plugin.app as never, plugin.settings as never);
      await importer.importPage(page);
      isImported = true;
      lastSynced = new Date().toISOString();
    } finally {
      importing = false;
    }
  }

  async function handleSync() {
    if (!page) return;
    importing = true;
    try {
      const importer = new Importer(plugin.app as never, plugin.settings as never);
      await importer.syncPage(page);
      lastSynced = new Date().toISOString();
    } finally {
      importing = false;
    }
  }

  function formatDate(iso: string): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  $: if (previewEl && markdownContent && !loading) renderMarkdown();
</script>

<div class="notion-article-detail">
  {#if loading}
    <div class="notion-empty-state">Loading…</div>
  {:else if errorMsg}
    <div class="notion-empty-state" style="color: var(--text-error);">{errorMsg}</div>
  {:else if page}
    <div class="notion-detail-header">
      <h2>{getPageTitle(page)}</h2>
      <div class="notion-detail-meta">
        <span>Created {formatDate(page.created_time)}</span>
        <span>·</span>
        <span>Edited {formatDate(page.last_edited_time)}</span>
      </div>
      <div class="notion-detail-actions">
        {#if !isImported}
          <button class="notion-btn-primary" on:click={handleImport} disabled={importing}>
            {importing ? 'Importing…' : '↓ Import'}
          </button>
        {:else}
          <button class="notion-btn-primary" on:click={handleSync} disabled={importing}>
            {importing ? 'Syncing…' : '↻ Sync Update'}
          </button>
        {/if}
        {#if onClose}
          <button class="notion-btn-secondary" on:click={onClose}>Close</button>
        {/if}
        {#if lastSynced}
          <span class="notion-action-sync-time">Last synced {formatDate(lastSynced)}</span>
        {/if}
      </div>
    </div>
    <div class="notion-detail-content markdown-rendered" bind:this={previewEl}></div>
  {/if}
</div>
