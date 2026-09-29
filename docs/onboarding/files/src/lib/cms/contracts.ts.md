# What This File Is For
This file defines the core TypeScript vocabulary of the CMS. It is a domain-contract file.

# Why This File Matters
This is one of the highest-leverage files in the repo because it tells you what shapes the rest of the system expects. A junior developer who understands this file will read the service layer and the route handlers much more confidently.

# Key Exports / Main Units
- `fieldTypes`, `tokenScopes`, `contentLifecycle`
  Literal arrays that define important allowed values.
- `FieldType`, `TokenScope`, `EntryStatus`, `UserRole`, `ContentTypeKind`
  Unions derived from those arrays.
- `ContentField`, `ContentTypeDefinition`
  The schema-builder contracts.
- `EntryRecord`, `EntryRevision`
  The main content objects and their history records.
- `MediaAsset`, `ApiTokenRecord`, `WebhookRecord`, `WebhookDeliveryRecord`, `AuditLogRecord`
  Platform-level supporting records.
- `PermissionKey`
  The string contract used for role-based authorization.
- `ListResult<T>`
  Shared list response shape.

# How It Works
The file creates a typed model of the CMS in three layers:
- allowed enums and unions
- core entities like content types and entries
- supporting records like webhooks, tokens, and audit logs

The important idea is that content is split into:
- metadata about structure: `ContentTypeDefinition`, `ContentField`
- metadata about operation: status, locale, revision, timestamps
- flexible user-defined values: `EntryRecord.values`

This separation explains why so much of the rest of the app is metadata-driven.

# How It Connects To Other Files
- `src/lib/cms/rbac.ts`
  Uses `PermissionKey` and `UserRole`.
- `src/lib/cms/query.ts`
  Uses `FieldType`, `EntryRecord`, and `ContentTypeDefinition`.
- `src/lib/cms/store.ts`
  Uses almost every major contract in this file.
- `prisma/schema.prisma`
  Represents the database-side version of the same concepts.
- UI files such as `entry-form-preview.tsx`
  Render based on `ContentTypeDefinition` and `EntryRecord`.

# Important Design Choices
- Use string unions instead of enums
  This keeps runtime and compile-time definitions close together.
- Keep `EntryRecord.values` as `Record<string, unknown>`
  This supports dynamic content models, but it also pushes more safety work into validation and careful use.
- Model permissions as `${domain}:${action}`
  This is simple and readable, but it requires discipline to keep names consistent.

# Things A Junior Dev Should Notice
- `ContentField` is doing a lot of work. It contains validation hints, relation metadata, and rendering hints.
- `PermissionAction` includes both CRUD-style actions and workflow actions like `publish` and `archive`.
- Not every concept is fully enforced by the type alone. For example, `EntryRecord.values` is intentionally broad.
- The contracts file captures intention, not full runtime safety.

# Code Review Lens
Focus on:
- whether new unions are reflected everywhere that switches on them
- whether new fields make hidden assumptions about rendering or validation
- whether a type change weakens a useful invariant

Watch for:
- broadening a type just to silence TypeScript
- adding a new permission string without checking authorization maps
- adding a new field type without touching query, validation, and UI rendering

# Common Change Scenarios
- Add a new field type
  Inspect `query.ts`, `store.ts`, and `entry-form-preview.tsx`.
- Add a new permission action
  Inspect `rbac.ts`, `cms-api.ts`, and affected routes.
- Add richer entry metadata
  Inspect API response shapes and Prisma schema alignment.
- Tighten a broad type
  Inspect every consumer before making the type narrower.

# Suggested Exercises
- Find three places where `ContentTypeDefinition` influences runtime behavior.
- List which fields in `EntryRecord` are user content versus system metadata.
- Identify one union in this file that would be dangerous to extend without a full search.
- Propose a typed wrapper around `EntryRecord.values` for one specific content type.

# Observed Facts vs Inference
Observed facts:
- This file defines the main TypeScript contracts for content types, entries, permissions, tokens, webhooks, and settings.
- The contracts support metadata-driven content and role-based authorization.

Inference / likely intent:
- The author wants most of the app to share one domain vocabulary so route handlers and UI can stay relatively thin.
