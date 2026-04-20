import { requestUrl } from 'obsidian';
import type { NotionListResult, NotionPage, NotionDatabase, NotionObject, NotionBlock } from '../types';

const BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';
const PAGE_SIZE = 20;

export class NotionClient {
  private headers: Record<string, string>;

  constructor(apiKey: string) {
    this.headers = {
      Authorization: `Bearer ${apiKey}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    };
  }

  async search(query: string): Promise<NotionListResult<NotionObject>> {
    const res = await requestUrl({
      url: `${BASE_URL}/search`,
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ query, page_size: PAGE_SIZE }),
    });
    return res.json as NotionListResult<NotionObject>;
  }

  async getPageChildren(pageId: string, cursor?: string | null): Promise<NotionListResult<NotionObject>> {
    let url = `${BASE_URL}/blocks/${pageId}/children?page_size=${PAGE_SIZE}`;
    if (cursor) url += `&start_cursor=${cursor}`;
    const res = await requestUrl({ url, method: 'GET', headers: this.headers });
    return res.json as NotionListResult<NotionObject>;
  }

  async queryDatabase(dbId: string, cursor: string | null): Promise<NotionListResult<NotionObject>> {
    const body: Record<string, unknown> = { page_size: PAGE_SIZE };
    if (cursor) body.start_cursor = cursor;
    const res = await requestUrl({
      url: `${BASE_URL}/databases/${dbId}/query`,
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });
    const data = res.json as NotionListResult<NotionObject>;
    return { results: Array.isArray(data?.results) ? data.results : [], has_more: data?.has_more ?? false, next_cursor: data?.next_cursor ?? null };
  }

  async getPage(pageId: string): Promise<NotionPage> {
    const res = await requestUrl({
      url: `${BASE_URL}/pages/${pageId}`,
      method: 'GET',
      headers: this.headers,
    });
    return res.json as NotionPage;
  }

  async getBlockChildren(blockId: string, cursor?: string | null): Promise<NotionListResult<NotionBlock>> {
    let url = `${BASE_URL}/blocks/${blockId}/children?page_size=100`;
    if (cursor) url += `&start_cursor=${cursor}`;
    const res = await requestUrl({ url, method: 'GET', headers: this.headers });
    return res.json as NotionListResult<NotionBlock>;
  }

  async getAllBlocks(blockId: string): Promise<NotionBlock[]> {
    const blocks: NotionBlock[] = [];
    let cursor: string | null = null;
    do {
      const result = await this.getBlockChildren(blockId, cursor);
      blocks.push(...result.results);
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);
    return blocks;
  }

  async getChildPages(pageId: string, cursor?: string | null): Promise<NotionListResult<NotionObject>> {
    let url = `${BASE_URL}/blocks/${pageId}/children?page_size=${PAGE_SIZE}`;
    if (cursor) url += `&start_cursor=${cursor}`;
    const res = await requestUrl({ url, method: 'GET', headers: this.headers });
    const data = res.json as NotionListResult<{
      id: string;
      type: string;
      child_page?: { title: string };
      child_database?: { title: string };
      has_children: boolean;
    }>;
    const items: NotionObject[] = (Array.isArray(data?.results) ? data.results : [])
      .filter(b => b.type === 'child_page' || b.type === 'child_database')
      .map(b => {
        if (b.type === 'child_database') {
          return {
            id: b.id,
            object: 'database' as const,
            title: [{ plain_text: b.child_database?.title || 'Untitled' }],
          } satisfies NotionDatabase;
        }
        return {
          id: b.id,
          object: 'page' as const,
          url: `https://notion.so/${b.id.replace(/-/g, '')}`,
          created_time: '',
          last_edited_time: '',
          parent: { type: 'page_id', page_id: pageId },
          properties: {
            title: { type: 'title', title: [{ plain_text: b.child_page?.title || 'Untitled' }] },
          },
        } satisfies NotionPage;
      });
    return { results: items, has_more: data?.has_more ?? false, next_cursor: data?.next_cursor ?? null };
  }
}

export function getPageTitle(page: NotionPage): string {
  if (!page?.properties) return 'Untitled';
  for (const value of Object.values(page.properties)) {
    if (value.type === 'title' && Array.isArray(value.title) && value.title.length > 0) {
      return (value.title as Array<{ plain_text: string }>).map(t => t.plain_text).join('');
    }
  }
  return 'Untitled';
}
