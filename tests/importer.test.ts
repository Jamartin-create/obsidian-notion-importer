import { TFile } from 'obsidian';
import { Importer } from '../src/importer';
import { NotionClient } from '../src/api/notion';
import type { NotionImporterSettings, NotionPage } from '../src/types';

describe('Importer', () => {
  const settings: NotionImporterSettings = {
    apiKey: 'test-key',
    selectedSources: [],
    importFolder: 'Notion',
    enableLogging: false,
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('writes Base-friendly frontmatter for database pages', async () => {
    const exists = jest.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false);
    const create = jest.fn().mockResolvedValue(undefined);
    const app = {
      vault: {
        adapter: { exists },
        createFolder: jest.fn(),
        create,
        modify: jest.fn(),
        getFiles: jest.fn().mockReturnValue([]),
        read: jest.fn(),
      },
    };

    const importer = new Importer(app as any, settings);
    const page: NotionPage = {
      id: 'page-1',
      url: 'https://notion.so/page-1',
      created_time: '2026-04-01T00:00:00.000Z',
      last_edited_time: '2026-04-28T00:00:00.000Z',
      object: 'page',
      parent: { type: 'database_id', database_id: 'db-1' },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'Alpha' }] },
        Status: { type: 'status', status: { name: 'In Progress' } },
        Tags: { type: 'multi_select', multi_select: [{ name: 'Roadmap' }, { name: 'Q2' }] },
      },
    };

    jest.spyOn(NotionClient.prototype, 'getAllBlocks').mockResolvedValue([]);
    jest.spyOn(Date.prototype, 'toISOString').mockReturnValue('2026-04-28T12:00:00.000Z');

    await importer.importPage(page);

    expect(app.vault.createFolder).toHaveBeenNthCalledWith(1, 'Notion');
    expect(app.vault.createFolder).toHaveBeenNthCalledWith(2, 'Notion/source');
    expect(app.vault.createFolder).toHaveBeenNthCalledWith(3, 'Notion/source/Untitled Database');
    expect(create).toHaveBeenNthCalledWith(
      1,
      'Notion/Untitled Database.base',
      'filters:\n' +
        '  and:\n' +
        '    - file.folder == "Notion/source/Untitled Database"\n' +
        '    - file.ext == "md"\n' +
        'views:\n' +
        '  - type: table\n' +
        '    name: "Untitled Database"\n' +
        '    order:\n' +
        '      - file.name\n',
    );
    expect(create).toHaveBeenNthCalledWith(
      2,
      'Notion/source/Untitled Database/Alpha_page1.md',
      '---\n' +
        'notion_id: page-1\n' +
        'notion_url: https://notion.so/page-1\n' +
        'notion_created_time: 2026-04-01T00:00:00.000Z\n' +
        'notion_last_edited_time: 2026-04-28T00:00:00.000Z\n' +
        'synced_at: 2026-04-28T12:00:00.000Z\n' +
        'notion_database_id: db-1\n' +
        'Name: Alpha\n' +
        'Status: "In Progress"\n' +
        'Tags: [Roadmap, Q2]\n' +
        '---\n\n',
    );
  });

  it('uses selected database source title for folder and base naming', async () => {
    const exists = jest.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false);
    const create = jest.fn().mockResolvedValue(undefined);
    const app = {
      vault: {
        adapter: { exists },
        createFolder: jest.fn(),
        create,
        modify: jest.fn(),
        getFiles: jest.fn().mockReturnValue([]),
        read: jest.fn(),
      },
    };

    const importer = new Importer(app as any, {
      ...settings,
      selectedSources: [{ id: 'db-1', title: 'Product Roadmap', type: 'database' }],
    });
    const page: NotionPage = {
      id: 'page-1',
      url: 'https://notion.so/page-1',
      created_time: '2026-04-01T00:00:00.000Z',
      last_edited_time: '2026-04-28T00:00:00.000Z',
      object: 'page',
      parent: { type: 'database_id', database_id: 'db-1' },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'Alpha' }] },
      },
    };

    jest.spyOn(NotionClient.prototype, 'getAllBlocks').mockResolvedValue([]);
    jest.spyOn(NotionClient.prototype, 'getDatabase').mockResolvedValue({
      id: 'db-1',
      object: 'database',
      title: [{ plain_text: 'Product Roadmap' }],
      properties: {
        Name: { name: 'Name', type: 'title' },
        Status: { name: 'Launch Status', type: 'status' },
      },
    });
    jest.spyOn(Date.prototype, 'toISOString').mockReturnValue('2026-04-28T12:00:00.000Z');

    await importer.importPage(page);

    expect(create).toHaveBeenNthCalledWith(
      1,
      'Notion/Product Roadmap.base',
      expect.stringContaining('displayName: "Launch Status"'),
    );
    expect(create).toHaveBeenNthCalledWith(
      2,
      'Notion/source/Product Roadmap/Alpha_page1.md',
      expect.any(String),
    );
  });

  it('treats data_source_id parents as database imports too', async () => {
    const exists = jest.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false);
    const create = jest.fn().mockResolvedValue(undefined);
    const app = {
      vault: {
        adapter: { exists },
        createFolder: jest.fn(),
        create,
        modify: jest.fn(),
        getFiles: jest.fn().mockReturnValue([]),
        read: jest.fn(),
      },
    };

    const importer = new Importer(app as any, {
      ...settings,
      selectedSources: [{ id: 'ds-1', title: 'Ops DB', type: 'database' }],
    });
    const page: NotionPage = {
      id: 'page-2',
      url: 'https://notion.so/page-2',
      created_time: '2026-04-01T00:00:00.000Z',
      last_edited_time: '2026-04-28T00:00:00.000Z',
      object: 'page',
      parent: { type: 'data_source_id', data_source_id: 'ds-1' },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'Bravo' }] },
      },
    };

    jest.spyOn(NotionClient.prototype, 'getAllBlocks').mockResolvedValue([]);
    jest.spyOn(NotionClient.prototype, 'getDatabase').mockResolvedValue({
      id: 'ds-1',
      object: 'database',
      title: [{ plain_text: 'Ops DB' }],
      properties: {
        Name: { name: 'Name', type: 'title' },
      },
    });
    jest.spyOn(Date.prototype, 'toISOString').mockReturnValue('2026-04-28T12:00:00.000Z');

    await importer.importPage(page);

    expect(create).toHaveBeenNthCalledWith(
      1,
      'Notion/Ops DB.base',
      expect.stringContaining('name: "Ops DB"'),
    );
    expect(create).toHaveBeenNthCalledWith(
      2,
      'Notion/source/Ops DB/Bravo_page2.md',
      expect.stringContaining('notion_database_id: ds-1'),
    );
  });

  it('updates an existing base file when schema-derived labels change', async () => {
    const exists = jest.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const create = jest.fn().mockResolvedValue(undefined);
    const modify = jest.fn().mockResolvedValue(undefined);
    const baseFile = new TFile();
    baseFile.path = 'Notion/Product Roadmap.base';
    baseFile.extension = 'base';
    const app = {
      vault: {
        adapter: { exists },
        createFolder: jest.fn(),
        create,
        modify,
        getFiles: jest.fn().mockReturnValue([]),
        read: jest.fn().mockResolvedValue('old base content'),
        getAbstractFileByPath: jest.fn().mockReturnValue(baseFile),
      },
    };

    const importer = new Importer(app as any, {
      ...settings,
      selectedSources: [{ id: 'db-1', title: 'Product Roadmap', type: 'database' }],
    });
    const page: NotionPage = {
      id: 'page-1',
      url: 'https://notion.so/page-1',
      created_time: '2026-04-01T00:00:00.000Z',
      last_edited_time: '2026-04-28T00:00:00.000Z',
      object: 'page',
      parent: { type: 'database_id', database_id: 'db-1' },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'Alpha' }] },
      },
    };

    jest.spyOn(NotionClient.prototype, 'getAllBlocks').mockResolvedValue([]);
    jest.spyOn(NotionClient.prototype, 'getDatabase').mockResolvedValue({
      id: 'db-1',
      object: 'database',
      title: [{ plain_text: 'Product Roadmap' }],
      properties: {
        Status: { name: 'Launch Status', type: 'status' },
      },
    });
    jest.spyOn(Date.prototype, 'toISOString').mockReturnValue('2026-04-28T12:00:00.000Z');

    await importer.importPage(page);

    expect(modify).toHaveBeenCalledWith(
      baseFile,
      expect.stringContaining('displayName: "Launch Status"'),
    );
  });
});
