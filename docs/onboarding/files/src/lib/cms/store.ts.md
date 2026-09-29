# What This File Is For
This file is the main domain service layer and temporary persistence layer. It is both a service module and an in-memory repository.

# Why This File Matters
This is the most important file in the repo. It teaches almost every major concept:
- how state is stored
- how writes are validated
- how permissions connect to domain behavior
- how side effects are attached to business actions
- where the future persistence abstraction likely belongs

# Key Exports / Main Units
- Read helpers: `getContentType`, `getEntry`, `listEntries`, `listContentTypes`, `listAuditLogs`, `listApiTokens`, `listWebhooks`, `listWebhookDeliveries`, `listRevisions`
  Read-only accessors over store state.
- Auth helpers: `authenticateLocalUser`, `registerInvitedUser`, `requestPasswordReset`, `resetPassword`, `resolveApiToken`, `resolveSession`
  Auth and identity lifecycle helpers.
- Content model helpers: `createContentType`, `updateContentType`, `deleteContentType`
  Schema-management operations.
- Entry lifecycle helpers: `createEntry`, `updateEntry`, `publishEntry`, `unpublishEntry`, `archiveEntry`, `deleteEntry`, `restoreRevision`
  Core content workflow operations.
- Platform helpers: `issueApiToken`, `revokeApiToken`, `createWebhook`, `testWebhook`, `createMediaAsset`, `recordAudit`
  Supporting system operations and side effects.
- `canPerform`
  Bridge from user identity to RBAC.

# How It Works
The file starts by cloning seeded data into a singleton process-local store on `globalThis`. That preserves state across module reloads in development.

From there, the file mixes four kinds of work:
- state access
- validation/coercion
- mutation logic
- side effects

Important control-flow patterns:
- Entry writes call `validateEntryValues` first.
- Successful writes usually update timestamps, version, and actor metadata.
- Revisions are recorded through `pushRevision`.
- Audit records are written through `recordAudit`.
- Webhook delivery attempts are triggered asynchronously but inline with the mutation path.

Example: `createEntry`
- resolve content type
- validate/coerce input values
- create a draft entry
- add revision snapshot
- write audit event
- trigger `entry.created` webhooks

Example: `publishEntry`
- find the entry
- change `status` and `publishedAt`
- increment version
- write revision
- write audit
- trigger `entry.published` webhooks

# How It Connects To Other Files
- `demo-data.ts`
  Seeds the initial store contents.
- `query.ts`
  Handles list-query transformation for `listEntries`.
- `security.ts`
  Supplies password and token helpers.
- `rbac.ts`
  Supplies role-permission checks through `can`.
- `cms-api.ts`
  Depends on `resolveApiToken`, `resolveSession`, and `canPerform`.
- Route handlers under `src/app/api`
  Delegate almost all meaningful work here.
- Admin pages
  Read the current in-memory state from here.

# Important Design Choices
- One central service file
  This favors readability for a small learning codebase, but it concentrates complexity.
- Global in-memory singleton
  This keeps setup easy, but it is not production-safe.
- Side effects inside the same module as domain mutation
  This keeps flows easy to trace, but it couples business logic to operational concerns.
- Metadata-driven validation
  The same entry validation logic can support many content types.

Tradeoffs:
- Simplicity now versus modularity later
- Inline side effects versus explicit event queues
- Flexible dynamic entries versus stronger static typing

# Things A Junior Dev Should Notice
- This file is doing the work of multiple future modules: repositories, services, policies, and side-effect adapters.
- A "successful" write is usually more than a single state change.
- The file uses optimistic in-memory updates; there is no transaction rollback if a later step fails.
- The webhook retry strategy stores failure metadata, but retries are not running in a true background worker.
- `createMediaAsset` writes to disk, which makes this file both business logic and infrastructure code.

# Code Review Lens
Focus on:
- whether mutations preserve all required side effects
- whether validation is complete for the field types being changed
- whether any new logic should be extracted instead of making this file harder to reason about
- whether write ordering could leave partially updated state

Watch for:
- adding a new write path that forgets revisions or audit logs
- making auth or permission decisions here that should live at the boundary
- silent divergence between content-type definitions and entry behavior
- hidden concurrency assumptions around `version` and lifecycle transitions

# Common Change Scenarios
- Add a new entry lifecycle action
  Inspect API routes, status rendering, audit logging, revision logic, and query filtering.
- Add a new field constraint
  Inspect `validateEntryValues`, `contracts.ts`, and any UI that should surface validation meaningfully.
- Replace in-memory state with Prisma
  Inspect almost every export in this file and decide which belong in repositories, services, and side-effect modules.
- Add stronger webhook semantics
  Inspect `attemptWebhookDelivery`, `triggerWebhook`, and how failures are surfaced to operators.
- Add media metadata extraction
  Inspect `createMediaAsset`, the media route, and the persistence model.

# Suggested Exercises
- Trace the full write path for publishing an entry and list every mutated collection.
- Identify one operation that should become transactional in a production version.
- Find one place where this file mixes domain logic and infrastructure logic.
- Propose a safe first refactor that makes the file easier to maintain without changing behavior.

# Observed Facts vs Inference
Observed facts:
- This file owns the current in-memory store and nearly all domain operations.
- It records revisions, audit logs, and webhook deliveries as part of mutation flows.
- It also handles auth-related state and media file writes.

Inference / likely intent:
- This file is intentionally acting as a "teaching monolith" that can later be decomposed into more production-like modules.
