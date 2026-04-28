import { buildDatabaseBaseFile, getDatabaseTitle } from '../../src/converter/base-file';
import type { NotionDatabase } from '../../src/types';

describe('obsidian-base helpers', () => {
  const database: NotionDatabase = {
    id: 'db-1',
    object: 'database',
    title: [{ plain_text: 'Product Roadmap' }],
    properties: {
      Name: { name: 'Name', type: 'title' },
      LaunchStatus: { name: 'Launch Status', type: 'status' },
    },
  };

  it('returns a readable database title', () => {
    expect(getDatabaseTitle(database)).toBe('Product Roadmap');
  });

  it('builds a minimal same-folder base file', () => {
    const result = buildDatabaseBaseFile('Notion', 'Notion/source/Product Roadmap', database);

    expect(result.path).toBe('Notion/Product Roadmap.base');
    expect(result.content).toBe(
      'filters:\n' +
        '  and:\n' +
        '    - file.folder == "Notion/source/Product Roadmap"\n' +
        '    - file.ext == "md"\n' +
        'properties:\n' +
        '  Name:\n' +
        '    displayName: "Name"\n' +
        '  "Launch Status":\n' +
        '    displayName: "Launch Status"\n' +
        'views:\n' +
        '  - type: table\n' +
        '    name: "Product Roadmap"\n' +
        '    order:\n' +
        '      - file.name\n'
    );
  });
});
