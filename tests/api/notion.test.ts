import { requestUrl } from 'obsidian';
import { NotionClient, getPageTitle } from '../../src/api/notion';
import type { NotionPage } from '../../src/types';

const mockRequestUrl = requestUrl as jest.Mock;

describe('NotionClient', () => {
  let client: NotionClient;

  beforeEach(() => {
    client = new NotionClient('test-api-key');
    mockRequestUrl.mockReset();
  });

  const mockResponse = (data: object) =>
    mockRequestUrl.mockResolvedValue({
      status: 200,
      headers: {},
      text: JSON.stringify(data),
    });

  describe('search', () => {
    it('calls search endpoint with query and correct headers', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.search('my query');
      expect(mockRequestUrl).toHaveBeenCalledWith(expect.objectContaining({
        url: 'https://api.notion.com/v1/search',
        method: 'POST',
        contentType: 'application/json',
        throw: false,
      }));
      const request = mockRequestUrl.mock.calls[0][0] as {
        headers: Record<string, string>;
        body: string;
      };
      expect(request.headers.authorization).toBe('Bearer test-api-key');
      expect(request.headers['Notion-Version']).toBe('2026-03-11');
      expect(request.headers['content-type']).toBe('application/json');
      expect(JSON.parse(request.body)).toEqual({
        query: 'my query',
        page_size: 20,
        sort: {
          timestamp: 'last_edited_time',
          direction: 'descending',
        },
      });
    });

    it('returns parsed results', async () => {
      mockResponse({ results: [{ id: '1', object: 'page' }], has_more: false, next_cursor: null });
      const result = await client.search('');
      expect(result.results).toHaveLength(1);
    });
  });

  describe('getPageChildren', () => {
    it('calls blocks children endpoint without cursor', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.getPageChildren('page-id');
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/blocks/page-id/children?page_size=20',
          method: 'GET',
        })
      );
    });

    it('appends start_cursor when provided', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.getPageChildren('page-id', 'cursor-123');
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/blocks/page-id/children?start_cursor=cursor-123&page_size=20',
        })
      );
    });
  });

  describe('queryDatabase', () => {
    it('calls database query endpoint without cursor', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.queryDatabase('db-id', null);
      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.notion.com/v1/data_sources/db-id/query',
          method: 'POST',
        })
      );
      const body = JSON.parse((mockRequestUrl.mock.calls[0][0] as { body: string }).body);
      expect(body.page_size).toBe(20);
      expect(body.start_cursor).toBeUndefined();
    });

    it('includes start_cursor in body when provided', async () => {
      mockResponse({ results: [], has_more: false, next_cursor: null });
      await client.queryDatabase('db-id', 'cursor-abc');
      const body = JSON.parse((mockRequestUrl.mock.calls[0][0] as { body: string }).body);
      expect(body.start_cursor).toBe('cursor-abc');
    });
  });

  describe('getPage', () => {
    it('fetches page by id', async () => {
      mockResponse({ id: 'page-id', object: 'page', properties: {}, created_time: '', last_edited_time: '', url: '', parent: { type: 'workspace', workspace: true } });
      const page = await client.getPage('page-id');
      expect(page.id).toBe('page-id');
    });
  });

  describe('getAllBlocks', () => {
    it('hydrates nested child blocks recursively', async () => {
      const getBlockChildren = jest.spyOn(client, 'getBlockChildren');
      getBlockChildren
        .mockResolvedValueOnce({
          results: [
            {
              id: 'parent',
              type: 'toggle',
              has_children: true,
              toggle: { rich_text: [{ plain_text: 'Parent', annotations: {} }] },
            } as any,
          ],
          has_more: false,
          next_cursor: null,
        })
        .mockResolvedValueOnce({
          results: [
            {
              id: 'child',
              type: 'paragraph',
              has_children: false,
              paragraph: { rich_text: [{ plain_text: 'Nested', annotations: {} }] },
            } as any,
          ],
          has_more: false,
          next_cursor: null,
        });

      const blocks = await client.getAllBlocks('root-page');

      expect(getBlockChildren).toHaveBeenNthCalledWith(1, 'root-page', null);
      expect(getBlockChildren).toHaveBeenNthCalledWith(2, 'parent', null);
      expect(blocks).toEqual([
        expect.objectContaining({
          id: 'parent',
          children: [
            expect.objectContaining({
              id: 'child',
            }),
          ],
        }),
      ]);
    });
  });
});

describe('getPageTitle', () => {
  it('returns title from title-type property', () => {
    const page: NotionPage = {
      id: '1', url: '', created_time: '', last_edited_time: '', object: 'page',
      parent: { type: 'workspace', workspace: true },
      properties: {
        Name: { type: 'title', title: [{ plain_text: 'My Title' }] },
      },
    };
    expect(getPageTitle(page)).toBe('My Title');
  });

  it('returns Untitled when no title property exists', () => {
    const page: NotionPage = {
      id: '1', url: '', created_time: '', last_edited_time: '', object: 'page',
      parent: { type: 'workspace', workspace: true },
      properties: {},
    };
    expect(getPageTitle(page)).toBe('Untitled');
  });
});
