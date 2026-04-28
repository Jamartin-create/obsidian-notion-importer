import { Client } from "@notionhq/client";
import type {
  SupportedFetch,
  SupportedRequestInit,
} from "@notionhq/client/build/src/fetch-types";
import { requestUrl } from "obsidian";
import type {
  NotionListResult,
  NotionPage,
  NotionDatabase,
  NotionObject,
  NotionBlock,
} from "../types";
import { createLogger } from "../tools/logger";

const NOTION_VERSION = "2026-03-11";
const PAGE_SIZE = 20;

const logger = createLogger("notion-api");
const notionFetch: SupportedFetch = async (url, init) => {
  const headers = normalizeHeaders(init?.headers);
  if (init?.body instanceof FormData) {
    throw new Error(
      "FormData requests are not supported by the Obsidian Notion adapter.",
    );
  }

  logger.debug("sdk transport request", {
    url,
    method: init?.method ?? "GET",
  });

  const response = await requestUrl({
    url,
    method: init?.method ?? "GET",
    headers,
    body: typeof init?.body === "string" ? init.body : undefined,
    contentType: getContentType(headers),
    throw: false,
  });

  logger.debug("sdk transport response", {
    url,
    status: response.status,
  });

  return {
    ok: response.status >= 200 && response.status < 300,
    status: response.status,
    headers: response.headers,
    text: async () => response.text,
  };
};

interface SearchFilter {
  property: "object";
  value: "page" | "data_source";
}

export class NotionClient {
  private client: Client;

  constructor(apiKey: string) {
    this.client = new Client({
      auth: apiKey,
      notionVersion: NOTION_VERSION,
      fetch: notionFetch,
    });
  }

  async search(
    query: string,
    filter?: SearchFilter,
  ): Promise<NotionListResult<NotionObject>> {
    logger.debug("search request", { query, filter });
    const response = await this.client.search({
      query,
      filter,
      page_size: PAGE_SIZE,
      sort: {
        timestamp: "last_edited_time",
        direction: "descending",
      },
    });

    const results = response.results
      .map((result) =>
        this.normalizeSearchResult(result as Record<string, unknown>),
      )
      .filter((result): result is NotionObject => result !== null);

    logger.debug("search response", {
      query,
      count: results.length,
      hasMore: response.has_more,
    });

    return {
      results,
      has_more: response.has_more ?? false,
      next_cursor: response.next_cursor ?? null,
    };
  }

  async getPageChildren(
    pageId: string,
    cursor?: string | null,
  ): Promise<NotionListResult<NotionObject>> {
    return this.getChildPages(pageId, cursor);
  }

  async queryDatabase(
    dbId: string,
    cursor: string | null,
  ): Promise<NotionListResult<NotionObject>> {
    logger.debug("query data source request", { dbId, cursor });
    const response = await this.client.dataSources.query({
      data_source_id: dbId,
      start_cursor: cursor ?? undefined,
      page_size: PAGE_SIZE,
    });

    const results = response.results
      .map((result) =>
        this.normalizePageResult(result as Record<string, unknown>),
      )
      .filter((result): result is NotionPage => result !== null);

    logger.debug("query data source response", {
      dbId,
      count: results.length,
      hasMore: response.has_more,
    });

    return {
      results,
      has_more: response.has_more ?? false,
      next_cursor: response.next_cursor ?? null,
    };
  }

  async getPage(pageId: string): Promise<NotionPage> {
    logger.debug("get page request", { pageId });
    const response = await this.client.pages.retrieve({ page_id: pageId });
    if (response.object !== "page") {
      throw new Error(`Unexpected Notion object: ${response.object}`);
    }
    return this.normalizePageObject(
      response as unknown as Record<string, unknown>,
    );
  }

  async getDatabase(databaseId: string): Promise<NotionDatabase> {
    logger.debug("get data source request", { databaseId });
    const response = await this.client.dataSources.retrieve({
      data_source_id: databaseId,
    });

    return this.normalizeDataSourceObject(
      response as unknown as Record<string, unknown>,
    );
  }

  async getBlockChildren(
    blockId: string,
    cursor?: string | null,
  ): Promise<NotionListResult<NotionBlock>> {
    logger.debug("get block children request", { blockId, cursor });
    const response = await this.client.blocks.children.list({
      block_id: blockId,
      start_cursor: cursor ?? undefined,
      page_size: 100,
    });

    return {
      results: response.results.map((block) =>
        this.normalizeBlock(block as Record<string, unknown>),
      ),
      has_more: response.has_more ?? false,
      next_cursor: response.next_cursor ?? null,
    };
  }

  async getAllBlocks(blockId: string): Promise<NotionBlock[]> {
    const blocks: NotionBlock[] = [];
    let cursor: string | null = null;

    do {
      const result = await this.getBlockChildren(blockId, cursor);
      for (const block of result.results) {
        blocks.push(await this.hydrateBlockTree(block));
      }
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);

    logger.debug("get all blocks complete", { blockId, count: blocks.length });
    return blocks;
  }

  async getChildPages(
    pageId: string,
    cursor?: string | null,
  ): Promise<NotionListResult<NotionObject>> {
    logger.debug("get child pages request", { pageId, cursor });
    const response = await this.client.blocks.children.list({
      block_id: pageId,
      start_cursor: cursor ?? undefined,
      page_size: PAGE_SIZE,
    });

    const items = response.results
      .filter((block) => {
        const typedBlock = block as Record<string, unknown>;
        return (
          typedBlock.type === "child_page" ||
          typedBlock.type === "child_database"
        );
      })
      .map((block) => {
        const typedBlock = block as Record<string, unknown>;
        if (typedBlock.type === "child_database") {
          const childDatabase = typedBlock.child_database as
            | { title?: string }
            | undefined;
          return {
            id: String(typedBlock.id),
            object: "database" as const,
            title: [{ plain_text: childDatabase?.title || "Untitled" }],
          } satisfies NotionDatabase;
        }

        const childPage = typedBlock.child_page as
          | { title?: string }
          | undefined;
        return {
          id: String(typedBlock.id),
          object: "page" as const,
          url: `https://notion.so/${String(typedBlock.id).replace(/-/g, "")}`,
          created_time: "",
          last_edited_time: "",
          parent: { type: "page_id", page_id: pageId },
          properties: {
            title: {
              type: "title",
              title: [{ plain_text: childPage?.title || "Untitled" }],
            },
          },
        } satisfies NotionPage;
      });

    return {
      results: items,
      has_more: response.has_more ?? false,
      next_cursor: response.next_cursor ?? null,
    };
  }

  private normalizeSearchResult(
    result: Record<string, unknown>,
  ): NotionObject | null {
    if (result.object === "data_source") {
      return this.normalizeDataSourceObject(result);
    }
    if (result.object === "page") {
      return this.normalizePageResult(result);
    }
    return null;
  }

  private normalizePageResult(
    result: Record<string, unknown>,
  ): NotionPage | null {
    if (result.object !== "page") return null;

    return {
      id: String(result.id),
      object: "page",
      url:
        typeof result.url === "string"
          ? result.url
          : `https://notion.so/${String(result.id).replace(/-/g, "")}`,
      created_time:
        typeof result.created_time === "string" ? result.created_time : "",
      last_edited_time:
        typeof result.last_edited_time === "string"
          ? result.last_edited_time
          : "",
      parent: this.normalizeParent(result.parent),
      properties: (result.properties ?? {}) as NotionPage["properties"],
    };
  }

  private normalizePageObject(result: Record<string, unknown>): NotionPage {
    return {
      id: String(result.id),
      object: "page",
      url: String(
        result.url ??
          `https://notion.so/${String(result.id).replace(/-/g, "")}`,
      ),
      created_time: String(result.created_time ?? ""),
      last_edited_time: String(result.last_edited_time ?? ""),
      parent: this.normalizeParent(result.parent),
      properties: result.properties as NotionPage["properties"],
    };
  }

  private normalizeDataSourceObject(
    result: Record<string, unknown>,
  ): NotionDatabase {
    const title = Array.isArray(result.title)
      ? result.title.map((item) => ({
          plain_text:
            item && typeof item === "object" && "plain_text" in item
              ? String((item as { plain_text?: string }).plain_text ?? "")
              : "",
        }))
      : [];

    return {
      id: String(result.id),
      object: "database",
      title: title.length > 0 ? title : [{ plain_text: "Untitled" }],
      properties: this.normalizeDataSourceProperties(result.properties),
    };
  }

  private normalizeParent(parent: unknown): NotionPage["parent"] {
    if (!parent || typeof parent !== "object" || !("type" in parent)) {
      return { type: "unknown" };
    }

    const typedParent = parent as {
      type: string;
      database_id?: string;
      data_source_id?: string;
      page_id?: string;
      workspace?: boolean;
    };

    return {
      type: typedParent.type,
      database_id: typedParent.database_id,
      data_source_id: typedParent.data_source_id,
      page_id: typedParent.page_id,
      workspace: typedParent.workspace,
    };
  }

  private normalizeBlock(block: Record<string, unknown>): NotionBlock {
    return {
      ...block,
      id: String(block.id),
      type: String(block.type ?? "unknown"),
      has_children: Boolean(block.has_children),
    } as NotionBlock;
  }

  private normalizeDataSourceProperties(
    properties: unknown,
  ): NotionDatabase["properties"] {
    if (!properties || typeof properties !== "object") return undefined;

    const entries = Object.entries(properties as Record<string, unknown>).map(
      ([key, value]) => {
        const property = value as { name?: string; type?: string } | undefined;
        return [
          key,
          {
            name: property?.name ?? key,
            type: property?.type ?? "unknown",
          },
        ] as const;
      },
    );

    return Object.fromEntries(entries);
  }

  private async hydrateBlockTree(block: NotionBlock): Promise<NotionBlock> {
    if (!block.has_children) return block;

    const children: NotionBlock[] = [];
    let cursor: string | null = null;

    do {
      const result = await this.getBlockChildren(block.id, cursor);
      for (const child of result.results) {
        children.push(await this.hydrateBlockTree(child));
      }
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);

    return {
      ...block,
      children,
    };
  }
}

function normalizeHeaders(
  headers?: SupportedRequestInit["headers"],
): Record<string, string> {
  if (!headers) return {};
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key, String(value)]),
  );
}

function getContentType(headers: Record<string, string>): string | undefined {
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === "content-type") return value;
  }
  return undefined;
}

export function getPageTitle(page: NotionPage): string {
  if (!page?.properties) return "Untitled";
  for (const value of Object.values(page.properties)) {
    if (
      value.type === "title" &&
      Array.isArray(value.title) &&
      value.title.length > 0
    ) {
      return (value.title as Array<{ plain_text: string }>)
        .map((t) => t.plain_text)
        .join("");
    }
  }
  return "Untitled";
}
