import type {
  ApiTokenRecord,
  AuditLogRecord,
  CmsSettings,
  ContentTypeDefinition,
  EntryRecord,
  EntryRevision,
  LocaleRecord,
  MediaAsset,
  PluginRecord,
  SessionRecord,
  UserRecord,
  WebhookDeliveryRecord,
  WebhookRecord,
} from "@/lib/cms/contracts";
import { createPlainToken, hashOpaqueToken, hashPassword, lastFour } from "@/lib/cms/security";

const now = new Date("2026-03-20T11:00:00.000Z");
const iso = (offsetHours: number) =>
  new Date(now.getTime() + offsetHours * 60 * 60 * 1000).toISOString();

const adminPassword = "demo-admin-123";
const editorPassword = "demo-editor-123";

const seededApiToken = createPlainToken("cms");
const seededSessionToken = createPlainToken("session");

export const demoUsers: UserRecord[] = [
  {
    id: "user_admin",
    email: "admin@northstar.local",
    displayName: "Ada Maintainer",
    role: "admin",
    passwordHash: hashPassword(adminPassword),
    status: "active",
  },
  {
    id: "user_editor",
    email: "editor@northstar.local",
    displayName: "Eli Editor",
    role: "editor",
    passwordHash: hashPassword(editorPassword),
    status: "active",
  },
  {
    id: "user_author",
    email: "author@northstar.local",
    displayName: "Ari Author",
    role: "author",
    passwordHash: hashPassword("demo-author-123"),
    status: "active",
  },
  {
    id: "user_viewer",
    email: "viewer@northstar.local",
    displayName: "Vera Viewer",
    role: "viewer",
    passwordHash: hashPassword("demo-viewer-123"),
    status: "active",
  },
];

export const demoSessions: SessionRecord[] = [
  {
    id: "session_admin",
    userId: "user_admin",
    tokenHash: hashOpaqueToken(seededSessionToken),
    expiresAt: iso(48),
  },
];

export const demoLocales: LocaleRecord[] = [
  { code: "en", displayName: "English", isDefault: true },
  { code: "fr", displayName: "French", isDefault: false },
];

export const demoContentTypes: ContentTypeDefinition[] = [
  {
    id: "ct_article",
    uid: "api::article.article",
    apiId: "article",
    displayName: "Article",
    description: "Editorial articles with categories, hero media, and localized body copy.",
    kind: "collectionType",
    draftAndPublish: true,
    localized: true,
    createdAt: iso(-48),
    updatedAt: iso(-2),
    fields: [
      {
        id: "field_article_title",
        name: "title",
        displayName: "Title",
        type: "text",
        required: true,
      },
      {
        id: "field_article_slug",
        name: "slug",
        displayName: "Slug",
        type: "text",
        required: true,
        unique: true,
        pattern: "^[a-z0-9-]+$",
      },
      {
        id: "field_article_summary",
        name: "summary",
        displayName: "Summary",
        type: "markdown",
      },
      {
        id: "field_article_body",
        name: "body",
        displayName: "Body",
        type: "richText",
        required: true,
      },
      {
        id: "field_article_featured",
        name: "featured",
        displayName: "Featured",
        type: "boolean",
        defaultValue: false,
      },
      {
        id: "field_article_category",
        name: "category",
        displayName: "Category",
        type: "relation",
        relation: {
          relation: "oneToOne",
          target: "api::category.category",
        },
      },
      {
        id: "field_article_hero",
        name: "heroMedia",
        displayName: "Hero Media",
        type: "media",
      },
      {
        id: "field_article_seo",
        name: "seo",
        displayName: "SEO",
        type: "json",
      },
    ],
  },
  {
    id: "ct_category",
    uid: "api::category.category",
    apiId: "category",
    displayName: "Category",
    description: "Reusable taxonomy for editorial grouping.",
    kind: "collectionType",
    draftAndPublish: false,
    localized: false,
    createdAt: iso(-80),
    updatedAt: iso(-5),
    fields: [
      {
        id: "field_category_name",
        name: "name",
        displayName: "Name",
        type: "text",
        required: true,
        unique: true,
      },
      {
        id: "field_category_description",
        name: "description",
        displayName: "Description",
        type: "markdown",
      },
    ],
  },
  {
    id: "ct_homepage",
    uid: "api::homepage.homepage",
    apiId: "homepage",
    displayName: "Homepage",
    description: "Singleton landing page for web apps and marketing sites.",
    kind: "singleType",
    draftAndPublish: true,
    localized: true,
    createdAt: iso(-120),
    updatedAt: iso(-12),
    fields: [
      {
        id: "field_homepage_heading",
        name: "heading",
        displayName: "Heading",
        type: "text",
        required: true,
      },
      {
        id: "field_homepage_subheading",
        name: "subheading",
        displayName: "Subheading",
        type: "markdown",
      },
      {
        id: "field_homepage_blocks",
        name: "blocks",
        displayName: "Blocks",
        type: "dynamicZone",
        dynamicZoneComponents: ["shared.hero", "shared.ctaStrip", "shared.logoCloud"],
      },
    ],
  },
];

export const demoEntries: EntryRecord[] = [
  {
    id: "entry_category_platform",
    contentTypeUid: "api::category.category",
    locale: "en",
    status: "published",
    version: 1,
    createdBy: "Ada Maintainer",
    updatedBy: "Ada Maintainer",
    createdAt: iso(-72),
    updatedAt: iso(-72),
    publishedAt: iso(-72),
    archivedAt: null,
    deletedAt: null,
    values: {
      name: "Platform",
      description: "Cross-channel content powering docs, sites, and apps.",
    },
  },
  {
    id: "entry_article_launch_en",
    contentTypeUid: "api::article.article",
    locale: "en",
    status: "published",
    version: 3,
    createdBy: "Ari Author",
    updatedBy: "Eli Editor",
    createdAt: iso(-24),
    updatedAt: iso(-2),
    publishedAt: iso(-2),
    archivedAt: null,
    deletedAt: null,
    values: {
      title: "Shipping a developer-first CMS",
      slug: "shipping-a-developer-first-cms",
      summary: "A walkthrough of content APIs, revisions, and workflow guardrails.",
      body: "## Release highlights\n\n- Dynamic content models\n- Revision restore\n- API tokens with scopes",
      featured: true,
      category: "entry_category_platform",
      heroMedia: "media_hero_grid",
      seo: {
        title: "Shipping a developer-first CMS",
        description: "How Northstar CMS approaches structure, workflow, and secure content APIs.",
      },
    },
  },
  {
    id: "entry_article_launch_fr",
    contentTypeUid: "api::article.article",
    locale: "fr",
    status: "draft",
    version: 2,
    createdBy: "Ari Author",
    updatedBy: "Ari Author",
    createdAt: iso(-20),
    updatedAt: iso(-1),
    publishedAt: null,
    archivedAt: null,
    deletedAt: null,
    values: {
      title: "Lancer un CMS pour developpeurs",
      slug: "lancer-un-cms-pour-developpeurs",
      summary: "Version francaise en attente de revue.",
      body: "## Points forts\n\n- Modeles dynamiques\n- Journal d'audit\n- Webhooks",
      featured: false,
      category: "entry_category_platform",
      heroMedia: "media_hero_grid",
      seo: {
        title: "Lancer un CMS pour developpeurs",
        description: "Brouillon localise pret pour relecture.",
      },
    },
  },
  {
    id: "entry_homepage_en",
    contentTypeUid: "api::homepage.homepage",
    locale: "en",
    status: "published",
    version: 4,
    createdBy: "Ada Maintainer",
    updatedBy: "Eli Editor",
    createdAt: iso(-96),
    updatedAt: iso(-6),
    publishedAt: iso(-6),
    archivedAt: null,
    deletedAt: null,
    values: {
      heading: "Content infrastructure for technical teams",
      subheading: "Model once, publish everywhere, and keep workflow rules enforced server-side.",
      blocks: [
        { __component: "shared.hero", eyebrow: "Headless CMS", title: "Model content with confidence" },
        { __component: "shared.ctaStrip", label: "Create content type", href: "/admin/content-types/new" },
      ],
    },
  },
];

export const demoRevisions: EntryRevision[] = [
  {
    id: "rev_article_1",
    entryId: "entry_article_launch_en",
    version: 1,
    actor: "Ari Author",
    changeSummary: "Created draft",
    createdAt: iso(-24),
    snapshot: {
      title: "Shipping a developer-first CMS",
      slug: "shipping-a-developer-first-cms",
      featured: false,
    },
  },
  {
    id: "rev_article_2",
    entryId: "entry_article_launch_en",
    version: 2,
    actor: "Eli Editor",
    changeSummary: "Refined summary and added SEO payload",
    createdAt: iso(-12),
    snapshot: {
      title: "Shipping a developer-first CMS",
      slug: "shipping-a-developer-first-cms",
      featured: true,
    },
  },
];

export const demoMedia: MediaAsset[] = [
  {
    id: "media_hero_grid",
    fileName: "hero-grid.png",
    originalName: "hero-grid.png",
    mimeType: "image/png",
    format: "png",
    sizeBytes: 184_320,
    width: 1600,
    height: 900,
    altText: "Abstract layout showing CMS modules, APIs, and publishing stages.",
    caption: "Product hero visual",
    folder: "marketing",
    tags: ["hero", "launch"],
    url: "/uploads/hero-grid.png",
    isPrivate: false,
    variants: [
      { name: "thumbnail", url: "/uploads/hero-grid.thumbnail.png", width: 320, height: 180 },
      { name: "medium", url: "/uploads/hero-grid.medium.png", width: 960, height: 540 },
    ],
    createdAt: iso(-36),
    updatedAt: iso(-36),
  },
];

export const demoApiTokens: ApiTokenRecord[] = [
  {
    id: "token_preview",
    name: "preview-publisher",
    label: "Preview Publisher",
    scopes: ["read", "write"],
    expiresAt: iso(720),
    revokedAt: null,
    createdAt: iso(-8),
    lastFour: lastFour(seededApiToken),
    secretHash: hashOpaqueToken(seededApiToken),
  },
];

export const demoWebhooks: WebhookRecord[] = [
  {
    id: "webhook_publish_events",
    name: "Publish Events",
    url: "https://example.invalid/cms-hook",
    events: ["entry.created", "entry.updated", "entry.published"],
    isActive: true,
    secret: "whsec_demo_publish",
    createdAt: iso(-18),
    updatedAt: iso(-4),
  },
];

export const demoWebhookDeliveries: WebhookDeliveryRecord[] = [
  {
    id: "delivery_failed_1",
    webhookId: "webhook_publish_events",
    event: "entry.published",
    status: "failed",
    attemptCount: 2,
    nextAttemptAt: iso(1),
    responseCode: 503,
    responseBody: "Upstream unavailable",
    createdAt: iso(-3),
    updatedAt: iso(-2),
    payload: {
      entryId: "entry_article_launch_en",
      locale: "en",
      status: "published",
    },
  },
];

export const demoAuditLogs: AuditLogRecord[] = [
  {
    id: "audit_publish_1",
    actor: "Eli Editor",
    action: "entry.publish",
    entityType: "entry",
    entityId: "entry_article_launch_en",
    createdAt: iso(-2),
    metadata: {
      contentTypeUid: "api::article.article",
      locale: "en",
      version: 3,
    },
  },
  {
    id: "audit_token_1",
    actor: "Ada Maintainer",
    action: "token.issue",
    entityType: "apiToken",
    entityId: "token_preview",
    createdAt: iso(-8),
    metadata: {
      scopes: ["read", "write"],
    },
  },
];

export const demoPlugins: PluginRecord[] = [
  {
    name: "users-permissions",
    displayName: "Users & Permissions",
    version: "0.1.0",
    enabled: true,
    status: "ready",
    description: "Local auth, RBAC, invite, and reset flow scaffolding.",
  },
  {
    name: "upload",
    displayName: "Upload",
    version: "0.1.0",
    enabled: true,
    status: "ready",
    description: "Local disk uploads, metadata capture, and variant stubs.",
  },
  {
    name: "graphql",
    displayName: "GraphQL",
    version: "0.1.0",
    enabled: false,
    status: "disabled",
    description: "Schema generation placeholder with fail-safe startup behavior.",
  },
];

export const demoSettings: CmsSettings = {
  siteName: "Northstar CMS",
  siteDescription: "Self-hosted content infrastructure for technical teams.",
  faviconPath: "/favicon.ico",
  theme: "dawn",
  defaultPageSize: 20,
  maxPageSize: 50,
  allowedOrigins: ["http://localhost:3000"],
  timezone: "America/Los_Angeles",
  defaultLocale: "en",
  emailFrom: "noreply@northstar.local",
};

export const demoCredentials = {
  admin: { email: "admin@northstar.local", password: adminPassword },
  editor: { email: "editor@northstar.local", password: editorPassword },
  apiToken: seededApiToken,
  sessionToken: seededSessionToken,
};
