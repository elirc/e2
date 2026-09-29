import type {
  ContentTypeDefinition,
  EntryRecord,
  FieldType,
  ListResult,
} from "@/lib/cms/contracts";

type QueryOptions = URLSearchParams | Record<string, string | string[] | undefined>;

const toMap = (query: QueryOptions) => {
  if (query instanceof URLSearchParams) {
    return query;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item));
    } else if (typeof value === "string") {
      params.set(key, value);
    }
  }

  return params;
};

const normalizeValue = (input: string) => {
  if (input === "true") return true;
  if (input === "false") return false;
  if (input !== "" && !Number.isNaN(Number(input))) return Number(input);
  return input;
};

export const listResult = <T>(
  data: T[],
  page = 1,
  pageSize = 20,
  total = data.length,
): ListResult<T> => ({
  data,
  meta: {
    page,
    pageSize,
    total,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  },
});

export const applyEntryQuery = (
  entries: EntryRecord[],
  contentType: ContentTypeDefinition,
  query: QueryOptions,
) => {
  const params = toMap(query);
  const locale = params.get("locale");
  const publicationState = params.get("publicationState");
  const rawPage = Number(params.get("page") ?? "1");
  const rawPageSize = Number(params.get("pageSize") ?? "20");
  const page = Number.isInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 10000) : 1;
  const pageSize = Number.isInteger(rawPageSize) && rawPageSize > 0 ? Math.min(rawPageSize, 100) : 20;
  const sort = params.get("sort") ?? "updatedAt:desc";
  const fields = params.get("fields")?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
  const populate = params.get("populate");

  const filters = Array.from(params.entries()).filter(([key]) =>
    key.startsWith("filters[") && key.endsWith("]"),
  );

  let filtered = entries.filter((entry) => entry.contentTypeUid === contentType.uid);

  if (locale) {
    filtered = filtered.filter((entry) => entry.locale === locale);
  }

  if (publicationState === "preview") {
    filtered = filtered.filter((entry) => entry.status !== "deleted");
  } else {
    filtered = filtered.filter((entry) => entry.status === "published");
  }

  for (const [key, value] of filters) {
    const fieldName = key.slice("filters[".length, -1);
    const expected = normalizeValue(value);

    filtered = filtered.filter((entry) => {
      const actual = entry.values[fieldName];
      if (typeof actual === "string" && typeof expected === "string") {
        return actual.toLowerCase().includes(expected.toLowerCase());
      }

      return actual === expected;
    });
  }

  const [sortField, sortDirection] = sort.split(":");
  filtered = [...filtered].sort((left, right) => {
    const leftValue =
      Object.hasOwn(left.values, sortField) ? left.values[sortField] : (left as unknown as Record<string, unknown>)[sortField];
    const rightValue =
      Object.hasOwn(right.values, sortField) ? right.values[sortField] : (right as unknown as Record<string, unknown>)[sortField];

    if (leftValue === rightValue) return left.id.localeCompare(right.id);
    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
    }
    if (sortDirection === "asc") {
      return String(leftValue).localeCompare(String(rightValue));
    }
    return String(rightValue).localeCompare(String(leftValue));
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  const selected = paged.map((entry) => selectFields(entry, contentType, fields, populate));
  return listResult(selected, page, pageSize, total);
};

const selectFields = (
  entry: EntryRecord,
  contentType: ContentTypeDefinition,
  fields: string[],
  populate: string | null,
) => {
  const values = fields.length
    ? Object.fromEntries(
        Object.entries(entry.values).filter(([fieldName]) => fields.includes(fieldName)),
      )
    : entry.values;

  const populatedValues = populate === "*" ? populateRelations(values, contentType) : values;

  return {
    id: entry.id,
    locale: entry.locale,
    status: entry.status,
    version: entry.version,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    publishedAt: entry.publishedAt,
    attributes: structuredClone(populatedValues),
  };
};

const populateRelations = (
  values: Record<string, unknown>,
  contentType: ContentTypeDefinition,
) => {
  const populated = { ...values };

  for (const field of contentType.fields) {
    if (field.type !== "relation" && field.type !== "media") {
      continue;
    }

    const rawValue = values[field.name];
    if (rawValue === undefined || rawValue === null) {
      continue;
    }

    populated[field.name] = {
      ref: rawValue,
      type: field.type,
      target: field.type === "relation" ? field.relation?.target ?? null : "media",
    };
  }

  return populated;
};

export const coerceFieldValue = (value: unknown, type: FieldType): unknown => {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "number": {
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
      throw new Error("Expected a finite number.");
    }
    case "boolean":
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      throw new Error("Expected true or false.");
    case "json":
      return typeof value === "string" ? JSON.parse(value) : value;
    default: return value;
  }
};
