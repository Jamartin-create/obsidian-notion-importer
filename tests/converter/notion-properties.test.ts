import { normalizePageFrontmatter, notionPropertyToFrontmatterValue, sanitizeFrontmatterKey } from '../../src/converter/notion-properties';
import type { NotionPage, NotionProperty } from '../../src/types';

describe('sanitizeFrontmatterKey', () => {
  it('normalizes spacing and punctuation', () => {
    expect(sanitizeFrontmatterKey('Launch Status!')).toBe('launch_status');
  });

  it('falls back to field when empty after sanitization', () => {
    expect(sanitizeFrontmatterKey('***')).toBe('field');
  });
});

describe('notionPropertyToFrontmatterValue', () => {
  it('maps scalar and array property types', () => {
    const samples: Array<[NotionProperty, unknown]> = [
      [{ type: 'number', number: 42 }, 42],
      [{ type: 'checkbox', checkbox: true }, true],
      [{ type: 'select', select: { name: 'Open' } }, 'Open'],
      [{ type: 'multi_select', multi_select: [{ name: 'A' }, { name: 'B' }] }, ['A', 'B']],
      [{ type: 'people', people: [{ name: 'Ada' }, { id: 'u2' }] }, ['Ada', 'u2']],
      [{ type: 'relation', relation: [{ id: 'p1' }, { id: 'p2' }] }, ['p1', 'p2']],
      [{ type: 'date', date: { start: '2026-04-28', end: '2026-04-30' } }, '2026-04-28 -> 2026-04-30'],
      [{ type: 'formula', formula: { type: 'boolean', boolean: false } }, false],
    ];

    for (const [property, expected] of samples) {
      expect(notionPropertyToFrontmatterValue(property)).toEqual(expected);
    }
  });

  it('returns undefined for unsupported properties', () => {
    expect(notionPropertyToFrontmatterValue({ type: 'rollup' })).toBeUndefined();
  });
});

describe('normalizePageFrontmatter', () => {
  it('includes reserved metadata and sanitized page properties', () => {
    const page: NotionPage = {
      id: 'page-1',
      url: 'https://notion.so/page-1',
      created_time: '2026-04-01T00:00:00.000Z',
      last_edited_time: '2026-04-28T00:00:00.000Z',
      object: 'page',
      parent: { type: 'database_id', database_id: 'db-1' },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'Alpha' }] },
        'Launch Status': { type: 'status', status: { name: 'In Progress' } },
        Tags: { type: 'multi_select', multi_select: [{ name: 'Roadmap' }, { name: 'Q2' }] },
        notion_id: { type: 'rich_text', rich_text: [{ plain_text: 'collision' }] },
      },
    };

    expect(normalizePageFrontmatter(page, '2026-04-28T12:00:00.000Z')).toEqual({
      notion_id: 'page-1',
      notion_url: 'https://notion.so/page-1',
      notion_created_time: '2026-04-01T00:00:00.000Z',
      notion_last_edited_time: '2026-04-28T00:00:00.000Z',
      notion_database_id: 'db-1',
      synced_at: '2026-04-28T12:00:00.000Z',
      Name: 'Alpha',
      'Launch Status': 'In Progress',
      Tags: ['Roadmap', 'Q2'],
      'notion_id (Notion)': 'collision',
    });
  });
});
