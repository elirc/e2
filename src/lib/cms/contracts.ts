export const fieldTypes = [
  "text",
  "richText",
  "markdown",
  "number",
  "boolean",
  "date",
  "enum",
  "media",
  "relation",
  "component",
  "dynamicZone",
  "json",
] as const;

export const tokenScopes = ["read", "write", "manage"] as const;

export const contentLifecycle = [
  "draft",
  "published",
  "archived",
  "deleted",
] as const;

export type FieldType = (typeof fieldTypes)[number];
export type TokenScope = (typeof tokenScopes)[number];
export type EntryStatus = (typeof contentLifecycle)[number];
export type UserRole = "admin" | "editor" | "author" | "viewer" | "service";
export type ContentTypeKind = "collectionType" | "singleType";

export type RelationConfig = {
  relation: "oneToOne" | "oneToMany" | "manyToMany";
  target: string;
};

export type ContentField = {
  id: string;
  name: string;
  displayName: string;
  type: FieldType;
  required?: boolean;
  unique?: boolean;
  localized?: boolean;
  defaultValue?: string | number | boolean | null | string[];
  min?: number;
  max?: number;
  pattern?: string;
  enumValues?: string[];
  relation?: RelationConfig;
  componentUid?: string;
  dynamicZoneComponents?: string[];
};

export type ContentTypeDefinition = {
  id: string;
  uid: string;
  apiId: string;
  displayName: string;
  description: string;
  kind: ContentTypeKind;
  draftAndPublish: boolean;
  localized: boolean;
  createdAt: string;
  updatedAt: string;
  fields: ContentField[];
};

export type EntryRecord = {
  id: string;
  contentTypeUid: string;
  locale: string;
  status: EntryStatus;
  version: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  archivedAt: string | null;
  deletedAt: string | null;
  values: Record<string, unknown>;
};

export type EntryRevision = {
  id: string;
  entryId: string;
  version: number;
  actor: string;
  changeSummary: string;
  createdAt: string;
  snapshot: Record<string, unknown>;
};

export type MediaAsset = {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  format: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string;
  caption: string;
  folder: string;
  tags: string[];
  url: string;
  isPrivate: boolean;
  variants: { name: string; url: string; width: number | null; height: number | null }[];
  createdAt: string;
  updatedAt: string;
};

export type ApiTokenRecord = {
  id: string;
  name: string;
  label: string;
  scopes: TokenScope[];
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  lastFour: string;
  secretHash: string;
};

export type WebhookRecord = {
  id: string;
  name: string;
  url: string;
  events: string[];
  isActive: boolean;
  secret: string;
  createdAt: string;
  updatedAt: string;
};

export type WebhookDeliveryRecord = {
  id: string;
  webhookId: string;
  event: string;
  status: "queued" | "success" | "failed";
  attemptCount: number;
  nextAttemptAt: string | null;
  responseCode: number | null;
  responseBody: string | null;
  createdAt: string;
  updatedAt: string;
  payload: Record<string, unknown>;
};

export type AuditLogRecord = {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  metadata: Record<string, unknown>;
};

export type LocaleRecord = {
  code: string;
  displayName: string;
  isDefault: boolean;
};

export type UserRecord = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  status: "active" | "invited";
  invitedBy?: string;
  resetToken?: string;
  resetExpiresAt?: string;
};

export type SessionRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
};

export type PluginRecord = {
  name: string;
  displayName: string;
  version: string;
  enabled: boolean;
  status: "ready" | "disabled" | "error";
  description: string;
};

export type CmsSettings = {
  siteName: string;
  siteDescription: string;
  faviconPath: string;
  theme: "dawn" | "graphite";
  defaultPageSize: number;
  maxPageSize: number;
  allowedOrigins: string[];
  timezone: string;
  defaultLocale: string;
  emailFrom: string;
};

export type PermissionDomain =
  | "contentTypes"
  | "entries"
  | "media"
  | "users"
  | "roles"
  | "settings"
  | "webhooks"
  | "plugins"
  | "tokens";

export type PermissionAction =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "publish"
  | "archive"
  | "manage";

export type PermissionKey = `${PermissionDomain}:${PermissionAction}`;

export type DashboardSummary = {
  users: number;
  contentTypes: number;
  entries: number;
  publishedEntries: number;
  webhooks: number;
  mediaAssets: number;
  activeTokens: number;
};

export type ListResult<T> = {
  data: T[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    pageCount: number;
  };
};
