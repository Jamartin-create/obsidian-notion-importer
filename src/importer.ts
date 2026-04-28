import { App, Notice, normalizePath, TFile } from 'obsidian';
import type { NotionDatabase, NotionPage, NotionImporterSettings } from './types';
import { NotionClient, getPageTitle } from './api/notion';
import { buildFrontMatter, convertBlocks } from './converter/notion-to-md';
import { normalizePageFrontmatter } from './converter/notion-properties';
import { buildDatabaseBaseFile, getDatabaseTitle } from './converter/base-file';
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
    const markdown = buildFrontMatter(normalizePageFrontmatter(page, syncedAt)) + convertBlocks(blocks);
    const database = await this.getDatabaseContext(client, page);
    const targetFolder = database
      ? await this.ensureDatabaseFolder(database)
      : await this.ensureFolder(this.settings.importFolder);
    if (database) {
      await this.ensureBaseFile(targetFolder, database);
    }
    const filePath = await this.resolveFilePath(title, page.id, targetFolder, Boolean(database));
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
    const markdown = buildFrontMatter(normalizePageFrontmatter(page, syncedAt)) + convertBlocks(blocks);
    const database = await this.getDatabaseContext(client, page);
    if (database) {
      const targetFolder = await this.ensureDatabaseFolder(database);
      await this.ensureBaseFile(targetFolder, database);
    }
    await this.app.vault.modify(existing, markdown);
    new Notice(`Synced: ${existing.basename}`);
  }

  private async ensureFolder(folderPath: string): Promise<string> {
    const normalized = normalizePath(folderPath);
    if (!(await this.app.vault.adapter.exists(normalized))) {
      await this.app.vault.createFolder(normalized);
    }
    return normalized;
  }

  private async resolveFilePath(
    title: string,
    notionId: string,
    folderPath: string,
    alwaysAppendId = false,
  ): Promise<string> {
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, '_');
    const shortId = notionId.replace(/-/g, '').substring(0, 8);
    const baseName = alwaysAppendId ? `${safeTitle}_${shortId}` : safeTitle;
    const base = normalizePath(`${folderPath}/${baseName}.md`);
    if (!(await this.app.vault.adapter.exists(base))) return base;
    return normalizePath(`${folderPath}/${safeTitle}_${shortId}.md`);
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

  private async getDatabaseContext(
    client: NotionClient,
    page: NotionPage,
  ): Promise<NotionDatabase | null> {
    const databaseParentId = this.getDatabaseParentId(page);
    if (!databaseParentId) {
      return null;
    }

    const fromSettings = this.settings.selectedSources.find(
      (source) => source.type === 'database' && source.id === databaseParentId,
    );

    try {
      const database = await client.getDatabase(databaseParentId);
      if (
        fromSettings &&
        (!database.title.length || database.title.every((item) => !item.plain_text.trim()))
      ) {
        return {
          ...database,
          title: [{ plain_text: fromSettings.title }],
        };
      }
      return database;
    } catch (error) {
      this.logger.error('load database context failed', error);
      if (fromSettings) {
        return {
          id: fromSettings.id,
          object: 'database',
          title: [{ plain_text: fromSettings.title }],
        };
      }
      return {
        id: databaseParentId,
        object: 'database',
        title: [{ plain_text: 'Untitled Database' }],
      };
    }
  }

  private async ensureDatabaseFolder(database: NotionDatabase): Promise<string> {
    await this.ensureFolder(this.settings.importFolder);
    const sourceRoot = await this.ensureFolder(
      normalizePath(`${this.settings.importFolder}/source`),
    );
    const databaseFolder = normalizePath(`${sourceRoot}/${this.sanitizeFileName(getDatabaseTitle(database))}`);
    return this.ensureFolder(databaseFolder);
  }

  private async ensureBaseFile(folderPath: string, database: NotionDatabase): Promise<void> {
    const baseFile = buildDatabaseBaseFile(this.settings.importFolder, folderPath, database);
    if (!(await this.app.vault.adapter.exists(baseFile.path))) {
      await this.app.vault.create(baseFile.path, baseFile.content);
      return;
    }

    const existing = this.app.vault.getAbstractFileByPath(baseFile.path);
    if (existing instanceof TFile) {
      const current = await this.app.vault.read(existing);
      if (current !== baseFile.content) {
        await this.app.vault.modify(existing, baseFile.content);
      }
    }
  }

  private sanitizeFileName(value: string): string {
    return value.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Untitled Database';
  }

  private getDatabaseParentId(page: NotionPage): string | null {
    if (page.parent.type === 'database_id' && page.parent.database_id) {
      return page.parent.database_id;
    }

    if (page.parent.type === 'data_source_id' && page.parent.data_source_id) {
      return page.parent.data_source_id;
    }

    return null;
  }
}
