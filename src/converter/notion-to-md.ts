import type {
  FrontmatterData,
  FrontmatterScalar,
  NotionBlock,
  NotionRichText,
} from '../types';

interface RenderContext {
  indent: string;
  quotePrefix: string;
}

const ROOT_CONTEXT: RenderContext = {
  indent: '',
  quotePrefix: '',
};

export function richTextToMarkdown(richText: NotionRichText[]): string {
  if (!richText || richText.length === 0) return '';

  return richText.map((rt) => {
    let text = rt.plain_text ?? rt.text?.content ?? '';
    const href = rt.href ?? rt.text?.link?.url ?? null;
    const { bold, italic, code, strikethrough, underline } = rt.annotations;

    if (code) text = `\`${text}\``;
    if (bold) text = `**${text}**`;
    if (italic) text = `*${text}*`;
    if (strikethrough) text = `~~${text}~~`;
    if (underline) text = `<u>${text}</u>`;
    if (href) text = `[${text}](${href})`;

    return text;
  }).join('');
}

export function convertBlock(block: NotionBlock): string {
  return renderBlock(block, ROOT_CONTEXT);
}

export function convertBlocks(blocks: NotionBlock[]): string {
  return renderBlocks(blocks, ROOT_CONTEXT);
}

export function buildFrontMatter(frontmatter: FrontmatterData): string {
  const lines = Object.entries(frontmatter).map(([key, value]) => `${serializeYamlKey(key)}: ${serializeFrontmatterValue(value)}`);
  return `---\n${lines.join('\n')}\n---\n\n`;
}

function renderBlocks(blocks: NotionBlock[], context: RenderContext): string {
  return blocks.map((block) => renderBlock(block, context)).join('');
}

function renderBlock(block: NotionBlock, context: RenderContext): string {
  const type = block.type;
  const data = block[type] as Record<string, unknown> | undefined;
  const richText = richTextToMarkdown((data?.rich_text as NotionRichText[]) ?? []);

  switch (type) {
    case 'paragraph':
      return `${applyPrefixes(richText || '', context)}\n\n${renderChildBlocks(block, context)}`;
    case 'heading_1':
      return `${applyPrefixes(`# ${richText}`, context)}\n\n`;
    case 'heading_2':
      return `${applyPrefixes(`## ${richText}`, context)}\n\n`;
    case 'heading_3':
      return `${applyPrefixes(`### ${richText}`, context)}\n\n`;
    case 'bulleted_list_item':
      return renderListItem('-', richText, block, context);
    case 'numbered_list_item':
      return renderListItem('1.', richText, block, context);
    case 'to_do': {
      const check = data?.checked ? 'x' : ' ';
      return renderListItem(`- [${check}]`, richText, block, context);
    }
    case 'toggle': {
      const header = richText || 'Toggle';
      const line = applyPrefixes(`- ${header}`, context);
      const children = renderChildBlocks(block, nestedContext(context));
      return `${line}\n${children || ''}${children ? '\n' : ''}`;
    }
    case 'code': {
      const lang = (data?.language as string) || '';
      const codeText = richTextToMarkdown((data?.rich_text as NotionRichText[]) ?? [])
        .replace(/\\`/g, '`');
      return `${context.quotePrefix}${context.indent}\`\`\`${lang}\n${codeText}\n${context.quotePrefix}${context.indent}\`\`\`\n\n`;
    }
    case 'quote': {
      const content = applyPrefixes(richText, {
        ...context,
        quotePrefix: `${context.quotePrefix}> `,
      });
      const children = renderChildBlocks(block, {
        ...nestedContext(context),
        quotePrefix: `${context.quotePrefix}> `,
      });
      return `${content}\n\n${children}`;
    }
    case 'callout': {
      const icon = extractCalloutIcon(data);
      const content = applyPrefixes(`${icon}${icon ? ' ' : ''}${richText}`, {
        ...context,
        quotePrefix: `${context.quotePrefix}> `,
      });
      const children = renderChildBlocks(block, {
        ...nestedContext(context),
        quotePrefix: `${context.quotePrefix}> `,
      });
      return `${content}\n\n${children}`;
    }
    case 'divider':
      return `${applyPrefixes('---', context)}\n\n`;
    case 'image':
      return renderMedia('![]', data, context);
    case 'video':
    case 'file':
    case 'pdf':
      return renderMedia('[attachment]', data, context);
    case 'bookmark': {
      const url = String(data?.url ?? '');
      return `${applyPrefixes(`[${url}](${url})`, context)}\n\n`;
    }
    case 'embed': {
      const url = String(data?.url ?? '');
      return `${applyPrefixes(`[embed](${url})`, context)}\n\n`;
    }
    case 'equation': {
      const expression = String((data?.expression as string) ?? '');
      return `${applyPrefixes(`$${expression}$`, context)}\n\n`;
    }
    case 'child_page': {
      const title = String((data?.title as string) ?? 'Untitled');
      return `${applyPrefixes(`> [child page: ${title}]`, context)}\n\n`;
    }
    case 'table_of_contents':
      return `${applyPrefixes('> [table of contents]', context)}\n\n`;
    case 'table':
      return renderTable(block, context);
    case 'table_row':
      return '';
    case 'column_list':
    case 'column':
    case 'synced_block':
      return renderChildBlocks(block, context);
    default:
      return `${applyPrefixes(`> [unsupported block: ${type}]`, context)}\n\n`;
  }
}

function renderListItem(marker: string, content: string, block: NotionBlock, context: RenderContext): string {
  const line = applyPrefixes(`${marker} ${content}`, context);
  const children = renderChildBlocks(block, nestedContext(context));
  return `${line}\n${children || ''}${children ? '\n' : ''}`;
}

function renderChildBlocks(block: NotionBlock, context: RenderContext): string {
  if (!block.children || block.children.length === 0) return '';
  return renderBlocks(block.children, context);
}

function renderMedia(
  marker: string,
  data: Record<string, unknown> | undefined,
  context: RenderContext,
): string {
  const typed = data as { type?: string; external?: { url?: string }; file?: { url?: string } } | undefined;
  const url = typed?.type === 'external' ? typed.external?.url : typed?.file?.url;
  const content = marker === '![]' ? `![](${url ?? ''})` : `[attachment](${url ?? ''})`;
  return `${applyPrefixes(content, context)}\n\n`;
}

function renderTable(block: NotionBlock, context: RenderContext): string {
  const rows = (block.children ?? []).filter((child) => child.type === 'table_row');
  if (rows.length === 0) return '';

  const cells = rows.map((row) => {
    const rowData = row.table_row as { cells?: NotionRichText[][] } | undefined;
    return (rowData?.cells ?? []).map((cell) => richTextToMarkdown(cell).replace(/\|/g, '\\|'));
  });

  const header = cells[0] ?? [];
  const divider = header.map(() => '---');
  const lines = [
    `| ${header.join(' | ')} |`,
    `| ${divider.join(' | ')} |`,
    ...cells.slice(1).map((row) => `| ${row.join(' | ')} |`),
  ];

  return lines.map((line) => applyPrefixes(line, context)).join('\n') + '\n\n';
}

function nestedContext(context: RenderContext): RenderContext {
  return {
    indent: `${context.indent}  `,
    quotePrefix: context.quotePrefix,
  };
}

function applyPrefixes(content: string, context: RenderContext): string {
  if (!content) return `${context.quotePrefix}${context.indent}`.trimEnd();
  const lines = content.split('\n');
  return lines.map((line) => `${context.quotePrefix}${context.indent}${line}`).join('\n');
}

function extractCalloutIcon(data: Record<string, unknown> | undefined): string {
  const icon = data?.icon as { type?: string; emoji?: string } | undefined;
  if (!icon) return '';
  if (icon.type === 'emoji') return icon.emoji ?? '';
  return '';
}

function serializeFrontmatterValue(value: FrontmatterScalar | FrontmatterScalar[]): string {
  if (Array.isArray(value)) {
    return `[${value.map(serializeScalar).join(', ')}]`;
  }
  return serializeScalar(value);
}

function serializeScalar(value: FrontmatterScalar): string {
  if (value === null) return 'null';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === '') return '""';
  if (/^[A-Za-z0-9_./:-]+$/.test(value)) return value;
  return JSON.stringify(value);
}

function serializeYamlKey(key: string): string {
  if (/^[A-Za-z0-9_./:-]+$/.test(key)) return key;
  return JSON.stringify(key);
}
