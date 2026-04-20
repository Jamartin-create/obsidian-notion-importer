import type { NotionBlock, NotionRichText } from '../types';

export function richTextToMarkdown(richText: NotionRichText[]): string {
  if (!richText || richText.length === 0) return '';
  return richText.map(rt => {
    let text = rt.plain_text;
    const { bold, italic, code, strikethrough } = rt.annotations;
    if (code) text = `\`${text}\``;
    if (bold) text = `**${text}**`;
    if (italic) text = `*${text}*`;
    if (strikethrough) text = `~~${text}~~`;
    return text;
  }).join('');
}

export function convertBlock(block: NotionBlock): string {
  const type = block.type;
  const data = block[type] as Record<string, unknown>;
  switch (type) {
    case 'paragraph':
      return richTextToMarkdown(data.rich_text as NotionRichText[]) + '\n\n';
    case 'heading_1':
      return `# ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n\n`;
    case 'heading_2':
      return `## ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n\n`;
    case 'heading_3':
      return `### ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n\n`;
    case 'bulleted_list_item':
      return `- ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n`;
    case 'numbered_list_item':
      return `1. ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n`;
    case 'to_do': {
      const check = (data.checked as boolean) ? 'x' : ' ';
      return `- [${check}] ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n`;
    }
    case 'code': {
      const lang = (data.language as string) || '';
      return `\`\`\`${lang}\n${richTextToMarkdown(data.rich_text as NotionRichText[])}\n\`\`\`\n\n`;
    }
    case 'quote':
      return `> ${richTextToMarkdown(data.rich_text as NotionRichText[])}\n\n`;
    case 'divider':
      return `---\n\n`;
    case 'image': {
      const img = data as { type: string; external?: { url: string }; file?: { url: string } };
      const url = img.type === 'external' ? img.external!.url : img.file!.url;
      return `![](${url})\n\n`;
    }
    default:
      return `> [unsupported block: ${type}]\n\n`;
  }
}

export function convertBlocks(blocks: NotionBlock[]): string {
  return blocks.map(convertBlock).join('');
}

export function buildFrontMatter(notionId: string, notionUrl: string, syncedAt: string): string {
  return `---\nnotion_id: ${notionId}\nnotion_url: ${notionUrl}\nsynced_at: ${syncedAt}\n---\n\n`;
}
