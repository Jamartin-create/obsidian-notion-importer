import { Plugin, WorkspaceLeaf } from 'obsidian';
import { DEFAULT_SETTINGS, NotionImporterSettingTab } from './settings';
import type { NotionImporterSettings, NotionListResult, NotionObject } from './types';
import { SidebarView, SIDEBAR_VIEW_TYPE } from './views/SidebarView';
import { ArticleModal } from './modals/ArticleModal';
import { configureLogger, createLogger } from './tools/logger';

const SOURCE_CACHE_TTL_MS = 5 * 60 * 1000;

interface SourceCacheEntry {
  expiresAt: number;
  value: NotionListResult<NotionObject>;
}

export default class NotionImporterPlugin extends Plugin {
  settings: NotionImporterSettings = { ...DEFAULT_SETTINGS };
  private sourceListCache = new Map<string, SourceCacheEntry>();
  private logger = createLogger('plugin');

  async onload(): Promise<void> {
    await this.loadSettings();
    configureLogger(() => this.settings.enableLogging);
    this.logger.debug('plugin loaded');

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
    this.clearSourceListCache();
    await this.saveData(this.settings);
    this.refreshSidebar();
  }

  getCachedSourceItems(key: string): NotionListResult<NotionObject> | null {
    const entry = this.sourceListCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.sourceListCache.delete(key);
      this.logger.debug('source cache expired', { key });
      return null;
    }
    this.logger.debug('source cache hit', { key });
    return entry.value;
  }

  setCachedSourceItems(key: string, value: NotionListResult<NotionObject>): void {
    this.sourceListCache.set(key, {
      value,
      expiresAt: Date.now() + SOURCE_CACHE_TTL_MS,
    });
    this.logger.debug('source cache set', { key, count: value.results.length });
  }

  clearSourceListCache(): void {
    this.sourceListCache.clear();
    this.logger.debug('source cache cleared');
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
