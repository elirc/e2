# What This File Is For
This file seeds the in-memory CMS with realistic demo data. It is a seed/data fixture module.

# Why This File Matters
This file matters because the whole app currently runs on top of it. It teaches what the "happy path" data looks like and exposes hidden assumptions in the UI and service layer.

# Key Exports / Main Units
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

# How It Works
The file builds a consistent miniature world:
- it creates roles and users
- gives the app a default session and API token
- defines a few content types
- provides entries that match those content types
- adds revisions, media, webhooks, and audit records that make the admin UI feel alive

It also uses helpers from `security.ts` to hash passwords and tokens rather than storing raw secrets.

# How It Connects To Other Files
- `src/lib/cms/store.ts`
  Clones these exports on startup to initialize process-local state.
- `src/app/page.tsx`
  Reads `demoCredentials` through store accessors for the landing page.
- `cms-api.ts`
  Uses demo credentials for the `x-demo-role` shortcut actor resolution.
- UI pages
  Depend on the seeded entries, revisions, and audit events to render useful examples.

# Important Design Choices
- Seed data is structurally realistic, not minimal
  This makes the repo better for learning because flows can be traced with meaningful examples.
- Passwords and tokens are seeded through hashing helpers
  That keeps the demo aligned with production instincts.
- The content types cover multiple patterns
  Collection type, single type, relations, booleans, markdown, rich text, JSON, localization, and dynamic zone metadata all appear.

# Things A Junior Dev Should Notice
- This file quietly documents many assumptions. For example, UI code often expects fields like `title`, `name`, or `heading` to exist in example data.
- Some seed values exist to exercise platform features, not just to look nice. Example: failed webhook deliveries and revision history.
- The data is internally consistent enough that it can teach you the execution flow, but it is still just seed data.

# Code Review Lens
Focus on:
- whether new seed data still matches the contracts
- whether examples remain representative of real use cases
- whether demo credentials or tokens accidentally become unsafe defaults beyond local use

Watch for:
- adding seed data that masks bugs by being too "perfect"
- changing a content-type definition without updating entries to match it
- introducing brittle UI dependencies on one specific seeded shape

# Common Change Scenarios
- Add a new content type example
  Inspect `store.ts`, any relevant admin page, and the public API routes.
- Add a new lifecycle example such as archived or deleted content
  Inspect query behavior and UI status rendering.
- Add more complex relation data
  Inspect `query.ts` population behavior and entry UI rendering.

# Suggested Exercises
- Pick one seeded article and trace how it appears in both the public API and the admin editor.
- Compare seeded content types to seeded entries and find one invariant they rely on.
- Identify one piece of seeded data that exists mainly to support debugging or observability.
- Propose one additional seed case that would expose a likely bug.

# Observed Facts vs Inference
Observed facts:
- The file seeds users, sessions, locales, content types, entries, revisions, media, tokens, webhooks, audit logs, settings, and credentials.
- Passwords and opaque tokens are hashed before storage.

Inference / likely intent:
- The seed data is designed to make the repo feel like a live CMS while keeping the runtime simple.
