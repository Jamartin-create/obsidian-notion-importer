import { Plugin } from 'obsidian';

export default class NotionImporterPlugin extends Plugin {
  async onload() {
    console.log('Notion Importer loaded');
  }
  async onunload() {}
}
