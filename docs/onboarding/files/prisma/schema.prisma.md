# `prisma/schema.prisma`

## What This File Is For
This file defines the target database schema for the CMS. It is a persistence contract, not an execution entry point.

## Why This File Matters
This file tells you what the system believes is important enough to store long-term. It teaches how the project thinks about identity, relations, auditability, and content lifecycle even though the current runtime uses in-memory state.

## Key Exports / Main Units
- `generator client`
  Declares Prisma client generation.
- `datasource db`
  Declares SQLite as the current target database.
- Models such as `User`, `Role`, `Permission`, `ContentType`, `Entry`, `EntryRevision`, `MediaAsset`, `ApiToken`, `Webhook`, `AuditLog`
  These are the important persistence units the rest of the app is organized around.

## How It Works
The schema separates system metadata from content payload:
- Users, roles, permissions, sessions, and API tokens model identity and access.
- Content types and content-type fields model the schema-builder part of the product.
- Entries store record metadata plus a `Json` `values` payload instead of normalizing every field into dedicated columns.
- Entry revisions snapshot prior content state.
- Media, locales, webhooks, audit logs, settings, plugins, and migration records support the rest of the CMS platform.

One important pattern is that the schema stores both:
- structural metadata, like `ContentTypeField`
- operational history, like `EntryRevision` and `AuditLog`

That is a clue that the product cares about workflow and traceability, not just storage.

## How It Connects To Other Files
- `src/lib/cms/contracts.ts`
  Defines the TypeScript-side equivalents of many of these concepts.
- `src/lib/cms/store.ts`
  Currently acts like the repository/service layer that would eventually persist to this schema.
- `src/app/api/...`
  Route handlers are already shaped as though these models exist behind the service layer.

## Important Design Choices
- JSON-backed `Entry.values`
  This favors dynamic schema flexibility over strict relational modeling for entry fields.
- Separate `ContentType` and `ContentTypeField`
  This matches the product goal of admin-defined models.
- Separate `Role`, `Permission`, and `RolePermission`
  This favors explicit RBAC over hard-coded booleans.
- Dedicated revision and audit tables
  This favors traceability and safer content workflows.

Tradeoff:
- Flexible JSON storage is easier for dynamic content models, but it moves more validation and query discipline into application code.

## Things A Junior Dev Should Notice
- The schema (21 models) is not used at runtime. No file in `src` imports a Prisma client, and `package.json` has no Prisma dependency. Treat it as a design document.
- `Entry` includes lifecycle metadata like `publishedAt`, `archivedAt`, and `deletedAt`; those fields are not optional product details.
- `Session` stores `hashedToken`, which implies plaintext session tokens should not be stored long-term.
- `Plugin` and `PluginSetting` exist even though the plugin system is still mostly scaffolding.

## Code Review Lens
Focus on:
- whether new fields preserve invariants or just add storage
- whether relations match actual read/write patterns
- whether uniqueness constraints exist where identity really matters
- whether soft-delete, revision, and audit semantics remain possible after schema changes

Watch for:
- adding nullable fields that blur important state distinctions
- changing model names or keys without checking route/service assumptions
- database design that makes permission or content queries much harder later
