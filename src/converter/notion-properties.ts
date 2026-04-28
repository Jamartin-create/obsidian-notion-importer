import type {
  FrontmatterData,
  FrontmatterScalar,
  FrontmatterValue,
  NotionFilesProperty,
  NotionFormulaProperty,
  NotionMultiSelectProperty,
  NotionPage,
  NotionPeopleProperty,
  NotionProperty,
  NotionRelationProperty,
  NotionRichTextProperty,
  NotionSelectProperty,
  NotionStatusProperty,
  NotionTitleProperty,
} from "../types";

const RESERVED_FRONTMATTER_KEYS = new Set([
  "notion_id",
  "notion_url",
  "notion_database_id",
  "notion_created_time",
  "notion_last_edited_time",
  "synced_at",
]);

export function sanitizeFrontmatterKey(key: string): string {
  const sanitized = key
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  return sanitized || "field";
}

export function resolveDisplayFrontmatterKey(
  propertyName: string,
  usedKeys: Set<string>,
): string {
  const trimmed = propertyName.trim();
  const baseKey = trimmed || "field";
  const normalizedLookupKey = sanitizeFrontmatterKey(baseKey);
  const preferredKey = RESERVED_FRONTMATTER_KEYS.has(normalizedLookupKey)
    ? `${baseKey} (Notion)`
    : baseKey;
  let candidate = preferredKey;
  let suffix = 2;

  while (usedKeys.has(candidate)) {
    candidate = `${preferredKey} ${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export function notionPropertyToFrontmatterValue(
  property: NotionProperty,
): FrontmatterValue | undefined {
  switch (property.type) {
    case "title": {
      const titleProperty = property as NotionTitleProperty;
      return joinPlainText(titleProperty.title);
    }
    case "rich_text": {
      const richTextProperty = property as NotionRichTextProperty;
      return joinPlainText(richTextProperty.rich_text);
    }
    case "number":
      return asNullableScalar((property as { number?: unknown }).number);
    case "select": {
      const selectProperty = property as NotionSelectProperty;
      return selectProperty.select?.name ?? null;
    }
    case "multi_select": {
      const multiSelectProperty = property as NotionMultiSelectProperty;
      return multiSelectProperty.multi_select?.map((item) => item.name ?? "").filter(Boolean) ?? [];
    }
    case "status": {
      const statusProperty = property as NotionStatusProperty;
      return statusProperty.status?.name ?? null;
    }
    case "checkbox":
      return Boolean(property.checkbox);
    case "url":
      return asNullableScalar((property as { url?: unknown }).url);
    case "email":
      return asNullableScalar((property as { email?: unknown }).email);
    case "phone_number":
      return asNullableScalar((property as { phone_number?: unknown }).phone_number);
    case "date":
      return normalizeDateValue(property.date ?? null);
    case "people": {
      const peopleProperty = property as NotionPeopleProperty;
      return peopleProperty.people?.map((person) => person.name ?? person.id ?? "").filter(Boolean) ?? [];
    }
    case "files": {
      const filesProperty = property as NotionFilesProperty;
      return filesProperty.files
        ?.map((file) => file.external?.url ?? file.file?.url ?? file.name ?? "")
        .filter(Boolean) ?? [];
    }
    case "relation": {
      const relationProperty = property as NotionRelationProperty;
      return relationProperty.relation?.map((relation) => relation.id ?? "").filter(Boolean) ?? [];
    }
    case "formula": {
      const formulaProperty = property as NotionFormulaProperty;
      return normalizeFormulaValue(formulaProperty.formula);
    }
    case "created_time":
      return asNullableScalar((property as { created_time?: unknown }).created_time);
    case "last_edited_time":
      return asNullableScalar((property as { last_edited_time?: unknown }).last_edited_time);
    default:
      return undefined;
  }
}

export function normalizePageFrontmatter(
  page: NotionPage,
  syncedAt: string,
): FrontmatterData {
  const frontmatter: FrontmatterData = {
    notion_id: page.id,
    notion_url: page.url,
    notion_created_time: page.created_time || null,
    notion_last_edited_time: page.last_edited_time || null,
    synced_at: syncedAt,
  };

  const databaseParentId = getDatabaseParentId(page);
  if (databaseParentId) {
    frontmatter.notion_database_id = databaseParentId;
  }

  const usedKeys = new Set(Object.keys(frontmatter));
  for (const [name, property] of Object.entries(page.properties ?? {})) {
    const value = notionPropertyToFrontmatterValue(property);
    if (value === undefined) continue;
    const key = resolveDisplayFrontmatterKey(name, usedKeys);
    frontmatter[key] = value;
    usedKeys.add(key);
  }

  return frontmatter;
}

function getDatabaseParentId(page: NotionPage): string | null {
  if (page.parent.type === "database_id" && page.parent.database_id) {
    return page.parent.database_id;
  }

  if (page.parent.type === "data_source_id" && page.parent.data_source_id) {
    return page.parent.data_source_id;
  }

  return null;
}
function joinPlainText(items?: Array<{ plain_text?: string }>): string {
  return items?.map((item) => item.plain_text ?? "").join("") ?? "";
}

function asNullableScalar(value: unknown): FrontmatterScalar {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return null;
}

function normalizeDateValue(
  date: { start?: string | null; end?: string | null } | null,
): FrontmatterScalar {
  if (!date?.start) return null;
  return date.end ? `${date.start} -> ${date.end}` : date.start;
}

function normalizeFormulaValue(
  formula:
    | { type: "string"; string?: string | null }
    | { type: "number"; number?: number | null }
    | { type: "boolean"; boolean?: boolean | null }
    | { type: "date"; date?: { start?: string | null; end?: string | null } | null }
    | undefined,
): FrontmatterValue | undefined {
  if (!formula) return undefined;
  switch (formula.type) {
    case "string":
      return formula.string ?? null;
    case "number":
      return formula.number ?? null;
    case "boolean":
      return formula.boolean ?? null;
    case "date":
      return normalizeDateValue(formula.date ?? null);
    default:
      return undefined;
  }
}
