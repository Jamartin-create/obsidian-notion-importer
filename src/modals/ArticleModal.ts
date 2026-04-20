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
