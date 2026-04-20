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
  getIcon(): string { return 'zap'; }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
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
