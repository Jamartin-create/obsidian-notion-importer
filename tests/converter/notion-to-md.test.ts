import { richTextToMarkdown, convertBlock, convertBlocks, buildFrontMatter } from '../../src/converter/notion-to-md';
import type { NotionBlock, NotionRichText } from '../../src/types';

function rt(text: string, ann: Partial<NotionRichText['annotations']> = {}): NotionRichText {
  return {
    plain_text: text,
    annotations: { bold: false, italic: false, code: false, strikethrough: false, underline: false, ...ann },
    href: null,
  };
}

function block(type: string, content: Record<string, unknown>): NotionBlock {
  return { id: 'id', type, has_children: false, [type]: content };
}

function blockWithChildren(type: string, content: Record<string, unknown>, children: NotionBlock[]): NotionBlock {
  return { id: 'id', type, has_children: true, children, [type]: content };
}

describe('richTextToMarkdown', () => {
  it('returns plain text unchanged', () => {
    expect(richTextToMarkdown([rt('hello')])).toBe('hello');
  });
  it('wraps bold', () => {
    expect(richTextToMarkdown([rt('b', { bold: true })])).toBe('**b**');
  });
  it('wraps italic', () => {
    expect(richTextToMarkdown([rt('i', { italic: true })])).toBe('*i*');
  });
  it('wraps inline code', () => {
    expect(richTextToMarkdown([rt('c', { code: true })])).toBe('`c`');
  });
  it('wraps strikethrough', () => {
    expect(richTextToMarkdown([rt('s', { strikethrough: true })])).toBe('~~s~~');
  });
  it('concatenates multiple items', () => {
    expect(richTextToMarkdown([rt('a '), rt('b', { bold: true })])).toBe('a **b**');
  });
  it('returns empty string for empty array', () => {
    expect(richTextToMarkdown([])).toBe('');
  });
  it('renders links and underline', () => {
    expect(richTextToMarkdown([{
      ...rt('docs', { underline: true }),
      href: 'https://example.com',
    }])).toBe('[<u>docs</u>](https://example.com)');
  });
});

describe('convertBlock', () => {
  it('paragraph', () => {
    expect(convertBlock(block('paragraph', { rich_text: [rt('Hello')] }))).toBe('Hello\n\n');
  });
  it('heading_1', () => {
    expect(convertBlock(block('heading_1', { rich_text: [rt('H1')] }))).toBe('# H1\n\n');
  });
  it('heading_2', () => {
    expect(convertBlock(block('heading_2', { rich_text: [rt('H2')] }))).toBe('## H2\n\n');
  });
  it('heading_3', () => {
    expect(convertBlock(block('heading_3', { rich_text: [rt('H3')] }))).toBe('### H3\n\n');
  });
  it('bulleted_list_item', () => {
    expect(convertBlock(block('bulleted_list_item', { rich_text: [rt('item')] }))).toBe('- item\n');
  });
  it('numbered_list_item', () => {
    expect(convertBlock(block('numbered_list_item', { rich_text: [rt('step')] }))).toBe('1. step\n');
  });
  it('to_do unchecked', () => {
    expect(convertBlock(block('to_do', { checked: false, rich_text: [rt('task')] }))).toBe('- [ ] task\n');
  });
  it('to_do checked', () => {
    expect(convertBlock(block('to_do', { checked: true, rich_text: [rt('done')] }))).toBe('- [x] done\n');
  });
  it('code block', () => {
    expect(convertBlock(block('code', { language: 'typescript', rich_text: [rt('const x = 1')] })))
      .toBe('```typescript\nconst x = 1\n```\n\n');
  });
  it('quote', () => {
    expect(convertBlock(block('quote', { rich_text: [rt('cited')] }))).toBe('> cited\n\n');
  });
  it('divider', () => {
    expect(convertBlock(block('divider', {}))).toBe('---\n\n');
  });
  it('external image', () => {
    expect(convertBlock(block('image', { type: 'external', external: { url: 'https://example.com/a.png' } })))
      .toBe('![](https://example.com/a.png)\n\n');
  });
  it('file image', () => {
    expect(convertBlock(block('image', { type: 'file', file: { url: 'https://s3.aws.com/a.png' } })))
      .toBe('![](https://s3.aws.com/a.png)\n\n');
  });
  it('unsupported block type degrades gracefully', () => {
    expect(convertBlock(block('unsupported_widget', {}))).toBe('> [unsupported block: unsupported_widget]\n\n');
  });
});

describe('convertBlocks', () => {
  it('joins multiple blocks', () => {
    const blocks = [
      block('heading_1', { rich_text: [rt('Title')] }),
      block('paragraph', { rich_text: [rt('Body')] }),
    ];
    expect(convertBlocks(blocks)).toBe('# Title\n\nBody\n\n');
  });

  it('renders nested bulleted lists', () => {
    const blocks = [
      blockWithChildren('bulleted_list_item', { rich_text: [rt('Parent')] }, [
        block('paragraph', { rich_text: [rt('Nested paragraph')] }),
        block('bulleted_list_item', { rich_text: [rt('Child')] }),
      ]),
    ];
    expect(convertBlocks(blocks)).toBe('- Parent\n  Nested paragraph\n\n  - Child\n\n');
  });

  it('renders toggles with nested content', () => {
    const blocks = [
      blockWithChildren('toggle', { rich_text: [rt('Details')] }, [
        block('paragraph', { rich_text: [rt('Inside')] }),
      ]),
    ];
    expect(convertBlocks(blocks)).toBe('- Details\n  Inside\n\n\n');
  });

  it('renders callouts and tables', () => {
    const callout = blockWithChildren('callout', {
      rich_text: [rt('Remember this')],
      icon: { type: 'emoji', emoji: '💡' },
    }, [
      block('paragraph', { rich_text: [rt('Nested note')] }),
    ]);
    const table = blockWithChildren('table', {}, [
      block('table_row', { cells: [[rt('Name')], [rt('Status')]] }),
      block('table_row', { cells: [[rt('Alpha')], [rt('Open')]] }),
    ]);

    expect(convertBlocks([callout, table])).toBe(
      '> 💡 Remember this\n\n>   Nested note\n\n| Name | Status |\n| --- | --- |\n| Alpha | Open |\n\n'
    );
  });

  it('renders bookmarks and equations', () => {
    expect(convertBlocks([
      block('bookmark', { url: 'https://example.com' }),
      block('equation', { expression: 'E=mc^2' }),
    ])).toBe('[https://example.com](https://example.com)\n\n$E=mc^2$\n\n');
  });
});

describe('buildFrontMatter', () => {
  it('produces valid front matter', () => {
    const result = buildFrontMatter({
      notion_id: 'abc-123',
      notion_url: 'https://notion.so/page',
      synced_at: '2024-01-01T00:00:00.000Z',
      Title: 'Hello world',
      Tags: ['alpha', 'beta'],
      archived: false,
    });
    expect(result).toBe('---\nnotion_id: abc-123\nnotion_url: https://notion.so/page\nsynced_at: 2024-01-01T00:00:00.000Z\nTitle: "Hello world"\nTags: [alpha, beta]\narchived: false\n---\n\n');
  });
});
