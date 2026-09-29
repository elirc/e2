import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type {
  ApiTokenRecord,
  AuditLogRecord,
  ContentTypeDefinition,
  DashboardSummary,
  EntryRecord,
  EntryRevision,
  MediaAsset,
  PermissionKey,
  PluginRecord,
  SessionRecord,
  TokenScope,
  UserRecord,
  WebhookDeliveryRecord,
  WebhookRecord,
} from "@/lib/cms/contracts";
import {
  demoApiTokens,
  demoAuditLogs,
  demoContentTypes,
  demoCredentials,
  demoEntries,
  demoLocales,
  demoMedia,
  demoPlugins,
  demoRevisions,
  demoSessions,
  demoSettings,
  demoUsers,
  demoWebhookDeliveries,
  demoWebhooks,
} from "@/lib/cms/demo-data";
import { applyEntryQuery, listResult } from "@/lib/cms/query";
import { can } from "@/lib/cms/rbac";
import {
  createPlainToken,
  hashOpaqueToken,
  hashPassword,
  lastFour,
  verifyPassword,
} from "@/lib/cms/security";
import { env } from "@/lib/config/env";

import { isPlainRecord, validateEntryValues } from "./entry-validation";

type CmsStore = {
  users: UserRecord[];
  sessions: SessionRecord[];
  contentTypes: ContentTypeDefinition[];
  entries: EntryRecord[];
  revisions: EntryRevision[];
  media: MediaAsset[];
  apiTokens: ApiTokenRecord[];
  webhooks: WebhookRecord[];
  webhookDeliveries: WebhookDeliveryRecord[];
  auditLogs: AuditLogRecord[];
  plugins: PluginRecord[];
};

const now = () => new Date().toISOString();
const createId = (prefix: string) => `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

const globalStore = globalThis as typeof globalThis & { __northstarStore?: CmsStore };

const seedStore = (): CmsStore => ({
  users: structuredClone(demoUsers),
  sessions: structuredClone(demoSessions),
  contentTypes: structuredClone(demoContentTypes),
  entries: structuredClone(demoEntries),
  revisions: structuredClone(demoRevisions),
  media: structuredClone(demoMedia),
  apiTokens: structuredClone(demoApiTokens),
  webhooks: structuredClone(demoWebhooks),
  webhookDeliveries: structuredClone(demoWebhookDeliveries),
  auditLogs: structuredClone(demoAuditLogs),
  plugins: structuredClone(demoPlugins),
});

const store = globalStore.__northstarStore ?? seedStore();
globalStore.__northstarStore = store;

const findUserById = (userId: string) => store.users.find((user) => user.id === userId) ?? null;

export const getStoreSnapshot = () => store;
export const getDemoCredentials = () => demoCredentials;
export const getSettings = () => demoSettings;
export const getLocales = () => demoLocales;
export const listPlugins = () => store.plugins;
export const listContentTypes = () => store.contentTypes;
export const listAuditLogs = (limit = 8) => store.auditLogs.slice(0, limit);
export const listApiTokens = () => store.apiTokens;
export const listWebhooks = () => store.webhooks;
export const listWebhookDeliveries = (webhookId?: string) =>
  webhookId
    ? store.webhookDeliveries.filter((item) => item.webhookId === webhookId)
    : store.webhookDeliveries;
export const listRevisions = (entryId: string) =>
  store.revisions.filter((revision) => revision.entryId === entryId);

export const getContentType = (uidOrApiId: string) =>
  store.contentTypes.find(
    (contentType) => contentType.uid === uidOrApiId || contentType.apiId === uidOrApiId,
  ) ?? null;

export const getEntry = (uid: string, id: string) => {
  const contentType = getContentType(uid);
  if (!contentType) {
    return null;
  }

  return (
    store.entries.find((item) => item.id === id && item.contentTypeUid === contentType.uid) ?? null
  );
};

export const recordAudit = (
  actor: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
) => {
  store.auditLogs.unshift({
    id: createId("audit"),
    actor,
    action,
    entityType,
    entityId,
    createdAt: now(),
    metadata,
  });
};

export const getDashboardSummary = (): DashboardSummary => ({
  users: store.users.length,
  contentTypes: store.contentTypes.length,
  entries: store.entries.length,
  publishedEntries: store.entries.filter((entry) => entry.status === "published").length,
  webhooks: store.webhooks.length,
  mediaAssets: store.media.length,
  activeTokens: store.apiTokens.filter((token) => !token.revokedAt).length,
});

export const createContentType = (
  input: Pick<
    ContentTypeDefinition,
    "uid" | "apiId" | "displayName" | "description" | "kind" | "draftAndPublish" | "localized" | "fields"
  >,
) => {
  const createdAt = now();
  const contentType: ContentTypeDefinition = {
    id: createId("ct"),
    ...input,
    createdAt,
    updatedAt: createdAt,
  };

  store.contentTypes.unshift(contentType);
  recordAudit("Ada Maintainer", "contentType.create", "contentType", contentType.id, {
    uid: contentType.uid,
    fields: contentType.fields.length,
  });

  return contentType;
};

export const updateContentType = (
  uid: string,
  patch: Partial<Omit<ContentTypeDefinition, "id" | "uid" | "createdAt">>,
) => {
  const contentType = getContentType(uid);
  if (!contentType) return null;

  Object.assign(contentType, patch, { updatedAt: now() });
  recordAudit("Ada Maintainer", "contentType.update", "contentType", contentType.id, { uid });
  return contentType;
};

export const deleteContentType = (uid: string) => {
  const index = store.contentTypes.findIndex((item) => item.uid === uid || item.apiId === uid);
  if (index < 0) return false;

  const [deleted] = store.contentTypes.splice(index, 1);
  recordAudit("Ada Maintainer", "contentType.delete", "contentType", deleted.id, { uid: deleted.uid });
  return true;
};

const pushRevision = (entry: EntryRecord, actor: string, changeSummary: string) => {
  store.revisions.unshift({
    id: createId("rev"),
    entryId: entry.id,
    version: entry.version,
    actor,
    changeSummary,
    createdAt: now(),
    snapshot: structuredClone(entry.values),
  });
};

const attemptWebhookDelivery = async (
  webhook: WebhookRecord,
  delivery: WebhookDeliveryRecord,
) => {
  delivery.attemptCount += 1;
  delivery.updatedAt = now();

  try {
    const response = await fetch(webhook.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-northstar-event": delivery.event,
        "x-northstar-signature": webhook.secret,
      },
      body: JSON.stringify(delivery.payload),
    });

    delivery.responseCode = response.status;
    delivery.responseBody = await response.text();

    if (!response.ok) {
      throw new Error(`Webhook returned ${response.status}`);
    }

    delivery.status = "success";
    delivery.nextAttemptAt = null;
  } catch (error) {
    delivery.status = "failed";
    delivery.responseBody = error instanceof Error ? error.message : "Unknown delivery error";
    delivery.responseCode ??= 503;
    delivery.nextAttemptAt = new Date(Date.now() + 2 ** delivery.attemptCount * 60_000).toISOString();
  }
};

const triggerWebhook = async (event: string, payload: Record<string, unknown>) => {
  for (const webhook of store.webhooks.filter((item) => item.isActive && item.events.includes(event))) {
    const delivery: WebhookDeliveryRecord = {
      id: createId("delivery"),
      webhookId: webhook.id,
      event,
      status: "queued",
      attemptCount: 0,
      nextAttemptAt: null,
      responseCode: null,
      responseBody: null,
      payload,
      createdAt: now(),
      updatedAt: now(),
    };

    store.webhookDeliveries.unshift(delivery);
    await attemptWebhookDelivery(webhook, delivery);
  }
};

export const listEntries = (uid: string, query: URLSearchParams) => {
  const contentType = getContentType(uid);
  if (!contentType) {
    return null;
  }

  return applyEntryQuery(store.entries, contentType, query);
};

export const createEntry = async (
  uid: string,
  rawValues: Record<string, unknown>,
  actor: string,
  locale = demoSettings.defaultLocale,
) => {
  const contentType = getContentType(uid);
  if (!contentType) {
    return { error: "Unknown content type." };
  }

  if (typeof locale !== "string" || !demoLocales.some((item) => item.code === locale) ||
      (!contentType.localized && locale !== demoSettings.defaultLocale)) {
    return { error: "Unsupported locale." };
  }
  const { errors, values } = validateEntryValues(contentType, rawValues);
  if (errors.length) {
    return { error: errors.join(" ") };
  }

  const createdAt = now();
  const entry: EntryRecord = {
    id: createId("entry"),
    contentTypeUid: contentType.uid,
    locale,
    status: "draft",
    version: 1,
    createdBy: actor,
    updatedBy: actor,
    createdAt,
    updatedAt: createdAt,
    publishedAt: null,
    archivedAt: null,
    deletedAt: null,
    values,
  };

  store.entries.unshift(entry);
  pushRevision(entry, actor, "Created draft");
  recordAudit(actor, "entry.create", "entry", entry.id, {
    contentTypeUid: contentType.uid,
    locale,
  });
  await triggerWebhook("entry.created", { entryId: entry.id, contentTypeUid: contentType.uid, locale });
  return { data: entry };
};

export const updateEntry = async (
  uid: string,
  id: string,
  rawValues: Record<string, unknown>,
  actor: string,
) => {
  const entry = getEntry(uid, id);
  const contentType = getContentType(uid);
  if (!entry || !contentType) {
    return { error: "Entry not found." };
  }

  if (!isPlainRecord(rawValues)) return { error: "Expected values object." };
  if (entry.status === "deleted" || entry.status === "archived") return { error: "Entry is not editable." };
  const { errors, values } = validateEntryValues(contentType, { ...entry.values, ...rawValues });
  if (errors.length) {
    return { error: errors.join(" ") };
  }

  entry.values = values;
  entry.updatedAt = now();
  entry.updatedBy = actor;
  entry.version += 1;
  pushRevision(entry, actor, "Updated entry");
  recordAudit(actor, "entry.update", "entry", entry.id, {
    contentTypeUid: contentType.uid,
    locale: entry.locale,
  });
  await triggerWebhook("entry.updated", { entryId: entry.id, contentTypeUid: contentType.uid, locale: entry.locale });
  return { data: entry };
};

export const publishEntry = async (uid: string, id: string, actor: string) => {
  const entry = getEntry(uid, id);
  if (!entry) {
    return null;
  }

  const contentType = getContentType(uid)!;
  if (entry.status === "deleted" || entry.status === "archived") return { error: "Entry cannot be published from this state." };
  const { errors, values } = validateEntryValues(contentType, entry.values);
  if (errors.length) return { error: errors.join(" ") };
  if (entry.status === "published") return entry;
  entry.values = values;
  entry.status = "published";
  entry.publishedAt = now();
  entry.updatedAt = now();
  entry.updatedBy = actor;
  entry.version += 1;
  pushRevision(entry, actor, "Published entry");
  recordAudit(actor, "entry.publish", "entry", entry.id, {
    contentTypeUid: uid,
    locale: entry.locale,
    version: entry.version,
  });
  await triggerWebhook("entry.published", { entryId: entry.id, contentTypeUid: uid, locale: entry.locale });
  return entry;
};

export const unpublishEntry = async (uid: string, id: string, actor: string) => {
  const entry = getEntry(uid, id);
  if (!entry) {
    return null;
  }

  if (entry.status === "deleted" || entry.status === "archived") return null;
  if (entry.status === "draft") return entry;
  entry.status = "draft";
  entry.publishedAt = null;
  entry.updatedAt = now();
  entry.updatedBy = actor;
  entry.version += 1;
  pushRevision(entry, actor, "Unpublished entry");
  recordAudit(actor, "entry.unpublish", "entry", entry.id, { contentTypeUid: uid });
  return entry;
};

export const deleteEntry = async (uid: string, id: string, actor: string) => {
  const entry = getEntry(uid, id);
  if (!entry) {
    return null;
  }

  entry.status = "deleted";
  entry.deletedAt = now();
  entry.updatedAt = now();
  entry.updatedBy = actor;
  recordAudit(actor, "entry.delete", "entry", entry.id, { contentTypeUid: uid });
  await triggerWebhook("entry.deleted", { entryId: entry.id, contentTypeUid: uid, locale: entry.locale });
  return entry;
};

export const archiveEntry = (uid: string, id: string, actor: string) => {
  const entry = getEntry(uid, id);
  if (!entry) {
    return null;
  }

  if (entry.status === "deleted") return null;
  if (entry.status === "archived") return entry;
  entry.status = "archived";
  entry.archivedAt = now();
  entry.updatedAt = now();
  entry.updatedBy = actor;
  recordAudit(actor, "entry.archive", "entry", entry.id, { contentTypeUid: uid });
  return entry;
};

export const restoreRevision = (entryId: string, revisionId: string, actor: string) => {
  const revision = store.revisions.find((item) => item.entryId === entryId && item.id === revisionId);
  const entry = store.entries.find((item) => item.id === entryId);
  if (!revision || !entry) {
    return null;
  }

  entry.values = structuredClone(revision.snapshot);
  entry.updatedAt = now();
  entry.updatedBy = actor;
  entry.version += 1;
  pushRevision(entry, actor, `Restored revision ${revision.version}`);
  recordAudit(actor, "entry.restoreRevision", "entry", entry.id, {
    revisionId,
    restoredVersion: revision.version,
  });
  return entry;
};

export const authenticateLocalUser = (email: string, password: string) => {
  const user = store.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return null;
  }

  const plainToken = createPlainToken("session");
  store.sessions.unshift({
    id: createId("session"),
    userId: user.id,
    tokenHash: hashOpaqueToken(plainToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  });

  recordAudit(user.displayName, "auth.login", "user", user.id, {});
  return { user, token: plainToken };
};

export const registerInvitedUser = (input: {
  email: string;
  displayName: string;
  role: UserRecord["role"];
  password: string;
}) => {
  const existing = store.users.find((user) => user.email.toLowerCase() === input.email.toLowerCase());
  if (existing) {
    return { error: "A user with that email already exists." };
  }

  const user: UserRecord = {
    id: createId("user"),
    email: input.email,
    displayName: input.displayName,
    role: input.role,
    passwordHash: hashPassword(input.password),
    status: "active",
  };

  store.users.unshift(user);
  recordAudit("Ada Maintainer", "auth.register", "user", user.id, { role: input.role });
  return { data: user };
};

export const requestPasswordReset = (email: string) => {
  const user = store.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return { ok: true };
  }

  user.resetToken = createPlainToken("reset");
  user.resetExpiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  recordAudit(user.displayName, "auth.reset.requested", "user", user.id, {});
  return { ok: true, previewToken: user.resetToken };
};

export const resetPassword = (token: string, nextPassword: string) => {
  const user = store.users.find((candidate) => candidate.resetToken === token);
  if (!user) {
    return { error: "Invalid reset token." };
  }

  user.passwordHash = hashPassword(nextPassword);
  user.resetToken = undefined;
  user.resetExpiresAt = undefined;
  recordAudit(user.displayName, "auth.reset.completed", "user", user.id, {});
  return { ok: true };
};

export const issueApiToken = (input: {
  name: string;
  label: string;
  scopes: TokenScope[];
  expiresAt: string | null;
}) => {
  const plainToken = createPlainToken("cms");
  const record: ApiTokenRecord = {
    id: createId("token"),
    name: input.name,
    label: input.label,
    scopes: input.scopes,
    expiresAt: input.expiresAt,
    revokedAt: null,
    createdAt: now(),
    lastFour: lastFour(plainToken),
    secretHash: hashOpaqueToken(plainToken),
  };

  store.apiTokens.unshift(record);
  recordAudit("Ada Maintainer", "token.issue", "apiToken", record.id, {
    scopes: input.scopes,
  });
  return { token: plainToken, record };
};

export const revokeApiToken = (tokenId: string) => {
  const token = store.apiTokens.find((candidate) => candidate.id === tokenId);
  if (!token) {
    return null;
  }

  token.revokedAt = now();
  recordAudit("Ada Maintainer", "token.revoke", "apiToken", token.id, {});
  return token;
};

export const resolveApiToken = (plainToken: string) => {
  const hash = hashOpaqueToken(plainToken);
  const token = store.apiTokens.find((candidate) => candidate.secretHash === hash);
  if (!token || token.revokedAt) {
    return null;
  }

  if (token.expiresAt && new Date(token.expiresAt).getTime() < Date.now()) {
    return null;
  }

  return token;
};

export const createWebhook = (input: Pick<WebhookRecord, "name" | "url" | "events" | "isActive" | "secret">) => {
  const createdAt = now();
  const webhook: WebhookRecord = {
    id: createId("webhook"),
    createdAt,
    updatedAt: createdAt,
    ...input,
  };

  store.webhooks.unshift(webhook);
  recordAudit("Ada Maintainer", "webhook.create", "webhook", webhook.id, {
    events: webhook.events,
  });
  return webhook;
};

export const testWebhook = async (id: string) => {
  const webhook = store.webhooks.find((candidate) => candidate.id === id);
  if (!webhook) {
    return null;
  }

  const payload = { type: "ping", timestamp: now(), source: "manual-test" };
  const delivery: WebhookDeliveryRecord = {
    id: createId("delivery"),
    webhookId: webhook.id,
    event: "webhook.test",
    status: "queued",
    attemptCount: 0,
    nextAttemptAt: null,
    responseCode: null,
    responseBody: null,
    createdAt: now(),
    updatedAt: now(),
    payload,
  };

  store.webhookDeliveries.unshift(delivery);
  await attemptWebhookDelivery(webhook, delivery);
  return delivery;
};

export const listMedia = () => listResult(store.media, 1, store.media.length, store.media.length);

export const createMediaAsset = async (input: {
  fileName: string;
  originalName: string;
  mimeType: string;
  buffer: ArrayBuffer;
  altText?: string;
  caption?: string;
  folder?: string;
  isPrivate?: boolean;
}) => {
  const uploadDir = path.join(/* turbopackIgnore: true */ process.cwd(), env.uploadDir);
  await mkdir(uploadDir, { recursive: true });
  const diskPath = path.join(uploadDir, input.fileName);
  await writeFile(diskPath, Buffer.from(input.buffer));

  const createdAt = now();
  const asset: MediaAsset = {
    id: createId("media"),
    fileName: input.fileName,
    originalName: input.originalName,
    mimeType: input.mimeType,
    format: input.fileName.split(".").pop() ?? "bin",
    sizeBytes: input.buffer.byteLength,
    width: null,
    height: null,
    altText: input.altText ?? "",
    caption: input.caption ?? "",
    folder: input.folder ?? "uploads",
    tags: [],
    url: `/${env.uploadDir.replace(/^public[\\/]/, "").replace(/\\/g, "/")}/${input.fileName}`,
    isPrivate: input.isPrivate ?? false,
    variants: [],
    createdAt,
    updatedAt: createdAt,
  };

  store.media.unshift(asset);
  recordAudit("Ada Maintainer", "media.upload", "media", asset.id, {
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
  });
  await triggerWebhook("media.uploaded", { mediaId: asset.id, url: asset.url });
  return asset;
};

export const resolveSession = (plainToken: string) => {
  const session = store.sessions.find((candidate) => candidate.tokenHash === hashOpaqueToken(plainToken));
  if (!session) {
    return null;
  }

  if (new Date(session.expiresAt).getTime() < Date.now()) {
    return null;
  }

  return findUserById(session.userId);
};

export const canPerform = (userId: string, permission: PermissionKey) => {
  const user = findUserById(userId);
  if (!user) {
    return false;
  }

  return can(user.role, permission);
};
