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
    data_source_id?: string;
    page_id?: string;
    workspace?: boolean;
  };
}

export interface NotionDatabase {
  id: string;
  title: Array<{ plain_text: string }>;
  object: "database";
  properties?: Record<string, { name?: string; type?: string }>;
}

export type NotionObject = NotionPage | NotionDatabase;

export interface NotionTitleProperty {
  type: "title";
  title?: Array<{ plain_text: string }>;
}

export interface NotionRichTextProperty {
  type: "rich_text";
  rich_text?: Array<{ plain_text: string }>;
}

export interface NotionNumberProperty {
  type: "number";
  number?: number | null;
}

export interface NotionSelectProperty {
  type: "select";
  select?: { name?: string | null } | null;
}

export interface NotionMultiSelectProperty {
  type: "multi_select";
  multi_select?: Array<{ name?: string | null }>;
}

export interface NotionStatusProperty {
  type: "status";
  status?: { name?: string | null } | null;
}

export interface NotionCheckboxProperty {
  type: "checkbox";
  checkbox?: boolean;
}

export interface NotionUrlProperty {
  type: "url";
  url?: string | null;
}

export interface NotionEmailProperty {
  type: "email";
  email?: string | null;
}

export interface NotionPhoneNumberProperty {
  type: "phone_number";
  phone_number?: string | null;
}

export interface NotionDateProperty {
  type: "date";
  date?: { start?: string | null; end?: string | null } | null;
}

export interface NotionPeopleProperty {
  type: "people";
  people?: Array<{ id?: string; name?: string | null }>;
}

export interface NotionFilesProperty {
  type: "files";
  files?: Array<{
    name?: string | null;
    type?: string;
    external?: { url?: string | null };
    file?: { url?: string | null };
  }>;
}

export interface NotionRelationProperty {
  type: "relation";
  relation?: Array<{ id?: string }>;
}

export interface NotionFormulaProperty {
  type: "formula";
  formula?:
    | { type: "string"; string?: string | null }
    | { type: "number"; number?: number | null }
    | { type: "boolean"; boolean?: boolean | null }
    | { type: "date"; date?: { start?: string | null; end?: string | null } | null };
}

export interface NotionCreatedTimeProperty {
  type: "created_time";
  created_time?: string;
}

export interface NotionLastEditedTimeProperty {
  type: "last_edited_time";
  last_edited_time?: string;
}

export interface NotionUnsupportedProperty {
  type: string;
  [key: string]: unknown;
}

export type NotionProperty =
  | NotionTitleProperty
  | NotionRichTextProperty
  | NotionNumberProperty
  | NotionSelectProperty
  | NotionMultiSelectProperty
  | NotionStatusProperty
  | NotionCheckboxProperty
  | NotionUrlProperty
  | NotionEmailProperty
  | NotionPhoneNumberProperty
  | NotionDateProperty
  | NotionPeopleProperty
  | NotionFilesProperty
  | NotionRelationProperty
  | NotionFormulaProperty
  | NotionCreatedTimeProperty
  | NotionLastEditedTimeProperty
  | NotionUnsupportedProperty;

export interface NotionBlock {
  id: string;
  type: string;
  has_children: boolean;
  children?: NotionBlock[];
  [key: string]: unknown;
}

export interface NotionRichText {
  type?: string;
  plain_text: string;
  annotations: {
    bold: boolean;
    italic: boolean;
    code: boolean;
    strikethrough: boolean;
    underline: boolean;
  };
  href: string | null;
  text?: {
    content?: string;
    link?: {
      url?: string | null;
    } | null;
  };
}

export interface NotionListResult<T> {
  results: T[];
  has_more: boolean;
  next_cursor: string | null;
}

export type FrontmatterScalar = string | number | boolean | null;
export type FrontmatterValue = FrontmatterScalar | FrontmatterScalar[];
export type FrontmatterData = Record<string, FrontmatterValue>;
