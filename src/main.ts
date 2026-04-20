import { Plugin, WorkspaceLeaf } from 'obsidian';
import { DEFAULT_SETTINGS, NotionImporterSettingTab } from './settings';
import type { NotionImporterSettings } from './types';
import { SidebarView, SIDEBAR_VIEW_TYPE } from './views/SidebarView';
import { ArticleModal } from './modals/ArticleModal';

export default class NotionImporterPlugin extends Plugin {
  settings: NotionImporterSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(SIDEBAR_VIEW_TYPE, leaf => new SidebarView(leaf, this));

    this.addRibbonIcon('zap', 'Open Notion Sidebar', () => {
      this.activateSidebarView();
    });

    this.addCommand({
      id: 'open-notion-sidebar',
      name: 'Open Notion Sidebar',
      callback: () => { this.activateSidebarView(); },
    });

    this.addSettingTab(new NotionImporterSettingTab(this.app, this));
  }

  async onunload(): Promise<void> {
    this.app.workspace.detachLeavesOfType(SIDEBAR_VIEW_TYPE);
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refreshSidebar();
  }

  openArticleModal(pageId: string): void {
    new ArticleModal(this.app, this, pageId).open();
  }

  private async activateSidebarView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(SIDEBAR_VIEW_TYPE);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getLeftLeaf(false) as WorkspaceLeaf;
    await leaf.setViewState({ type: SIDEBAR_VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  private refreshSidebar(): void {
    this.app.workspace.getLeavesOfType(SIDEBAR_VIEW_TYPE).forEach(leaf => {
      (leaf.view as SidebarView).refresh();
    });
  }
}
