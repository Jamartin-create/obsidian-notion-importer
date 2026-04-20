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
        ? ((obj as unknown as { title?: Array<{ plain_text: string }> }).title?.map((t) => t.plain_text).join('') || 'Untitled')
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
        return (value.title as Array<{ plain_text: string }>).map((t) => t.plain_text).join('');
      }
    }
    return 'Untitled';
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
