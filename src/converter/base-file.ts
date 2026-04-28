import { normalizePath } from 'obsidian';
import type { NotionDatabase } from '../types';
import { resolveDisplayFrontmatterKey } from './notion-properties';

export interface GeneratedBaseFile {
  path: string;
  content: string;
}

export function buildDatabaseBaseFile(
  importFolder: string,
  sourceFolderPath: string,
  database: NotionDatabase,
): GeneratedBaseFile {
  const title = getDatabaseTitle(database);
  const safeTitle = sanitizeFileName(title);
  const path = normalizePath(`${importFolder}/${safeTitle}.base`);
  const usedKeys = new Set<string>([
    'notion_id',
    'notion_url',
    'notion_database_id',
    'notion_created_time',
    'notion_last_edited_time',
    'synced_at',
  ]);
  const propertyEntries = Object.values(database.properties ?? {})
    .map((property) => {
      const name = property.name ?? '';
      const key = resolveDisplayFrontmatterKey(name, usedKeys);
      usedKeys.add(key);
      return name && key
        ? `  ${quoteYamlKey(key)}:\n    displayName: ${quoteYaml(name)}\n`
        : '';
    })
    .filter(Boolean)
    .join('');

  const propertiesSection = propertyEntries
    ? `properties:\n${propertyEntries}`
    : '';

  const content =
    `filters:\n` +
    `  and:\n` +
    `    - file.folder == ${quoteYaml(sourceFolderPath)}\n` +
    `    - file.ext == "md"\n` +
    (propertiesSection ? `${propertiesSection}` : '') +
    `views:\n` +
    `  - type: table\n` +
    `    name: ${quoteYaml(title)}\n` +
    `    order:\n` +
    `      - file.name\n`;

  return {
    path,
    content,
  };
}

export function getDatabaseTitle(database: NotionDatabase): string {
  const title = database.title.map((item) => item.plain_text).join('').trim();
  return title || 'Untitled Database';
}

function sanitizeFileName(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Untitled Database';
}

function quoteYaml(value: string): string {
  return JSON.stringify(value);
}

function quoteYamlKey(value: string): string {
  if (/^[A-Za-z0-9_./:-]+$/.test(value)) return value;
  return JSON.stringify(value);
}
