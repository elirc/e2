# `src/lib/cms/demo-data.ts`

## What This File Is For
This file seeds the in-memory CMS with realistic demo data. It is a seed/data fixture module.

## Why This File Matters
This file matters because the whole app currently runs on top of it. It teaches what the "happy path" data looks like and exposes hidden assumptions in the UI and service layer.

## Key Exports / Main Units
- `demoUsers`, `demoSessions`
  Seeded authentication state.
- `demoLocales`
  Available locales and the default locale pattern.
- `demoContentTypes`
  The most important seed export because it defines the schemas the rest of the demo uses.
- `demoEntries`, `demoRevisions`
  Seed content and its history.
- `demoMedia`, `demoApiTokens`, `demoWebhooks`, `demoWebhookDeliveries`, `demoAuditLogs`
  Seed operational data.
- `demoSettings`, `demoCredentials`
  Seed system configuration and developer-friendly credentials.

## How It Works
The file builds a consistent miniature world:
- it creates roles and users
- gives the app a default session and API token
- defines a few content types
- provides entries that match those content types
- adds revisions, media, webhooks, and audit records that make the admin UI feel alive

It also uses helpers from `security.ts` to hash passwords and tokens rather than storing raw secrets.

Two details shape runtime behavior:
- All seed timestamps are relative to a **fixed** clock, `2026-03-20T11:00:00Z` (`demo-data.ts:18-20`). The seeded session expires 48 hours after that (`iso(48)`), so it is already expired on any current date. That is why `tests/cms-boundaries.test.ts:39` logs in fresh instead of reusing `demoCredentials.sessionToken`. The seeded API token is valid for 720 hours after the fixed clock, so it has expired too.
- The plaintext API and session tokens are generated per process (`25-26`) and exported through `demoCredentials` (`479-484`). Passwords are hard-coded (`22-23`).

## How It Connects To Other Files
- `src/lib/cms/store.ts`
  Clones these exports on startup to initialize process-local state.
- `src/app/page.tsx`
  Reads `demoCredentials` through store accessors for the landing page.
- `cms-api.ts`
  Uses demo credentials for the `x-demo-role` shortcut actor resolution.
- UI pages
  Depend on the seeded entries, revisions, and audit events to render useful examples.

## Important Design Choices
- Seed data is structurally realistic, not minimal
  This makes the repo better for learning because flows can be traced with meaningful examples.
- Passwords and tokens are seeded through hashing helpers
  That keeps the demo aligned with production instincts.
- The content types cover multiple patterns
  Collection type, single type, relations, booleans, markdown, rich text, JSON, localization, and dynamic zone metadata all appear.

## Things A Junior Dev Should Notice
- `demoCredentials.admin.password` is rendered on the public landing page (`src/app/page.tsx:35-36`) and on `/setup` (`src/app/setup/page.tsx:44-45`). Anyone who can load the home page can log in as admin. That is acceptable for a local learning app and a blocker for any deployment.
- This file quietly documents many assumptions. For example, UI code often expects fields like `title`, `name`, or `heading` to exist in example data.
- Some seed values exist to exercise platform features, not just to look nice. Example: failed webhook deliveries and revision history.
- The data is internally consistent enough that it can teach you the execution flow, but it is still just seed data.

## Code Review Lens
Focus on:
- whether new seed data still matches the contracts
- whether examples remain representative of real use cases
- whether demo credentials or tokens accidentally become unsafe defaults beyond local use

Watch for:
- adding seed data that masks bugs by being too "perfect"
- changing a content-type definition without updating entries to match it
- introducing brittle UI dependencies on one specific seeded shape
