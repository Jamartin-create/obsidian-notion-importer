import { App, Notice, normalizePath, TFile } from 'obsidian';
import type { NotionPage, NotionImporterSettings } from './types';
import { NotionClient, getPageTitle } from './api/notion';
import { buildFrontMatter, convertBlocks } from './converter/notion-to-md';
import { createLogger } from './tools/logger';

export class Importer {
  private app: App;
  private settings: NotionImporterSettings;
  private logger = createLogger('importer');

  constructor(app: App, settings: NotionImporterSettings) {
    this.app = app;
    this.settings = settings;
  }

  async importPage(page: NotionPage): Promise<void> {
    const client = new NotionClient(this.settings.apiKey);
    const title = getPageTitle(page);
    this.logger.debug('import page', { pageId: page.id, title });
    const blocks = await client.getAllBlocks(page.id);
    const syncedAt = new Date().toISOString();
    const markdown = buildFrontMatter(page.id, page.url, syncedAt) + convertBlocks(blocks);
    await this.ensureFolder(this.settings.importFolder);
    const filePath = await this.resolveFilePath(title, page.id);
    await this.app.vault.create(filePath, markdown);
    new Notice(`Imported: ${title}`);
  }

  async syncPage(page: NotionPage): Promise<void> {
    const existing = await this.findFileByNotionId(page.id);
    if (!existing) {
      await this.importPage(page);
      return;
    }
    const client = new NotionClient(this.settings.apiKey);
    this.logger.debug('sync page', { pageId: page.id, file: existing.path });
    const blocks = await client.getAllBlocks(page.id);
    const syncedAt = new Date().toISOString();
    const markdown = buildFrontMatter(page.id, page.url, syncedAt) + convertBlocks(blocks);
    await this.app.vault.modify(existing, markdown);
    new Notice(`Synced: ${existing.basename}`);
  }

  private async ensureFolder(folderPath: string): Promise<void> {
    const normalized = normalizePath(folderPath);
    if (!(await this.app.vault.adapter.exists(normalized))) {
      await this.app.vault.createFolder(normalized);
    }
  }

  private async resolveFilePath(title: string, notionId: string): Promise<string> {
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, '_');
    const base = normalizePath(`${this.settings.importFolder}/${safeTitle}.md`);
    if (!(await this.app.vault.adapter.exists(base))) return base;
    const shortId = notionId.replace(/-/g, '').substring(0, 8);
    return normalizePath(`${this.settings.importFolder}/${safeTitle}_${shortId}.md`);
  }

  private async findFileByNotionId(notionId: string): Promise<TFile | null> {
    const folder = normalizePath(this.settings.importFolder);
    const files = this.app.vault.getFiles().filter(f => f.path.startsWith(folder) && f.extension === 'md');
    for (const file of files) {
      const content = await this.app.vault.read(file);
      if (content.includes(`notion_id: ${notionId}`)) return file;
    }
    return null;
  }
}
