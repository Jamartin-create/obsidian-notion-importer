export interface NotionImporterSettings {
  apiKey: string;
  selectedSources: NotionSource[];
  importFolder: string;
  enableLogging: boolean;
}

export const DEFAULT_SETTINGS: NotionImporterSettings = {
  apiKey: "",
  selectedSources: [],
  importFolder: "Notion",
  enableLogging: false,
};

export interface NotionSource {
  id: string;
  title: string;
  type: "page" | "database";
}

export interface NotionPage {
  id: string;
  url: string;
  created_time: string;
  last_edited_time: string;
  properties: Record<string, NotionProperty>;
  object: "page";
  parent: {
    type: string;
    database_id?: string;
    page_id?: string;
    workspace?: boolean;
  };
}

export interface NotionDatabase {
  id: string;
  title: Array<{ plain_text: string }>;
  object: "database";
}

export type NotionObject = NotionPage | NotionDatabase;

export interface NotionProperty {
  type: string;
  title?: Array<{ plain_text: string }>;
  [key: string]: unknown;
}

export interface NotionBlock {
  id: string;
  type: string;
  has_children: boolean;
  [key: string]: unknown;
}

export interface NotionRichText {
  plain_text: string;
  annotations: {
    bold: boolean;
    italic: boolean;
    code: boolean;
    strikethrough: boolean;
    underline: boolean;
  };
  href: string | null;
}

export interface NotionListResult<T> {
  results: T[];
  has_more: boolean;
  next_cursor: string | null;
}
