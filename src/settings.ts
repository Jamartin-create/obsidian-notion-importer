import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import type NotionImporterPlugin from './main';
import type { NotionSource } from './types';
import { NotionClient } from './api/notion';
import { AddSourceModal } from './modals/AddSourceModal';

export { DEFAULT_SETTINGS } from './types';
export type { NotionImporterSettings } from './types';

export class NotionImporterSettingTab extends PluginSettingTab {
  plugin: NotionImporterPlugin;
  private statusDot: HTMLElement | null = null;

  constructor(app: App, plugin: NotionImporterPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const header = containerEl.createDiv('notion-settings-header');
    header.createEl('h2', { text: 'Notion Importer' });
    this.statusDot = header.createSpan({ cls: 'notion-status-dot' });

    new Setting(containerEl)
      .setName('Notion API Key')
      .setDesc('Your Notion integration token (starts with secret_)')
      .addText(text =>
        text
          .setPlaceholder('secret_...')
          .setValue(this.plugin.settings.apiKey)
          .onChange(async value => {
            this.plugin.settings.apiKey = value;
            await this.plugin.saveSettings();
            this.setStatus(null);
          })
      )
      .addButton(btn =>
        btn.setButtonText('Verify').onClick(async () => {
          btn.setButtonText('Verifying…');
          btn.setDisabled(true);
          try {
            const client = new NotionClient(this.plugin.settings.apiKey);
            await client.search('');
            new Notice('✓ Notion API key is valid');
            this.setStatus(true);
          } catch {
            new Notice('✗ Failed to connect. Check your API key.');
            this.setStatus(false);
          } finally {
            btn.setButtonText('Verify');
            btn.setDisabled(false);
          }
        })
      );

    new Setting(containerEl)
      .setName('Import Folder')
      .setDesc('Vault folder where imported articles are saved')
      .addText(text =>
        text
          .setPlaceholder('Notion')
          .setValue(this.plugin.settings.importFolder)
          .onChange(async value => {
            this.plugin.settings.importFolder = value || 'Notion';
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Enable Logging')
      .setDesc('Print plugin debug logs to the developer console')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.enableLogging).onChange(async value => {
          this.plugin.settings.enableLogging = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName('Notion Sources')
      .setDesc('Pages and databases shown in the sidebar')
      .addButton(btn =>
        btn.setButtonText('+ Add Source').onClick(async () => {
          new AddSourceModal(this.app, this.plugin, async (source: NotionSource) => {
            if (this.plugin.settings.selectedSources.some(item => item.id === source.id)) {
              new Notice('This source is already added.');
              return;
            }
            this.plugin.settings.selectedSources.push(source);
            await this.plugin.saveSettings();
            this.display();
          }).open();
        })
      );

    const listEl = containerEl.createDiv('notion-sources-list');
    this.renderSourceList(listEl);
  }

  private setStatus(ok: boolean | null): void {
    if (!this.statusDot) return;
    this.statusDot.removeClass('is-ok', 'is-error');
    if (ok === true) this.statusDot.addClass('is-ok');
    else if (ok === false) this.statusDot.addClass('is-error');
  }

  private renderSourceList(container: HTMLElement): void {
    container.empty();
    const { selectedSources } = this.plugin.settings;
    if (selectedSources.length === 0) {
      container.createEl('p', { text: 'No sources added yet.', cls: 'notion-empty-state' });
      return;
    }
    selectedSources.forEach((source, index) => {
      new Setting(container)
        .setName(`${source.type === 'database' ? '🗃 ' : '📄 '}${source.title}`)
        .addButton(btn =>
          btn.setButtonText('Remove').onClick(async () => {
            this.plugin.settings.selectedSources.splice(index, 1);
            await this.plugin.saveSettings();
            this.display();
          })
        );
    });
  }
}
