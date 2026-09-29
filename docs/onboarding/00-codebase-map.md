# Codebase Map

## What kind of application this is
Observed from code:
- This is a modern full-stack Next.js application that simulates a self-hosted, Strapi-style headless CMS.
- It contains both UI routes and API routes in the same repo.
- The current runtime uses an in-memory store with seeded data, while a Prisma schema describes the intended long-term persistence model.

Inference / likely intent:
- The repo is deliberately shaped like a production CMS so a developer can learn architecture, boundaries, and tradeoffs before the persistence layer is fully implemented.

## Major architectural layers
- `src/app`
  Page-level UI and HTTP entry points. This is where browser requests and API requests enter the system.
- `src/components`
  Reusable presentation and page composition pieces. These mostly render data that already exists rather than owning core business logic.
- `src/lib/cms`
  Core domain layer. This is the most important folder for understanding how the system thinks about content types, entries, permissions, tokens, revisions, and webhooks.
- `src/lib/server`
  Request-boundary helpers: response shaping, actor resolution, and permission enforcement for routes.
- `prisma`
  Persistence contract. Even though the app currently runs in memory, this schema shows the data model the code is building toward.
- `scripts`
  Developer tooling. In this repo, the CLI is simple, but it signals that content models are meant to be exportable and automatable.
- `docs`
  Product and architecture notes. These explain the intended shape of the system and help connect code decisions to product goals.

## Major runtime boundaries
- UI
  Next.js page components under `src/app`.
- API
  Route handlers under `src/app/api`.
- Domain services
  `src/lib/cms/store.ts` and related helper modules.
- Auth and permission boundary
  `src/lib/server/cms-api.ts`, `src/lib/cms/security.ts`, and `src/lib/cms/rbac.ts`.
- Persistence boundary
  Currently the in-memory `store.ts`; future persistent boundary described in `prisma/schema.prisma`.
- Side effects
  Media writes to disk and webhook delivery attempts happen in the store layer.
- External integrations
  Webhook POSTs and future OAuth / email provider configuration.

## Most important directories and their responsibilities
- `src/lib/cms`
  Owns the domain vocabulary. If you do not understand this folder, the rest of the app will feel like wrappers.
- `src/app/api`
  Shows how HTTP requests map onto domain operations. This is where auth, validation, and route-level concerns meet the domain layer.
- `src/app/admin`
  Shows how the admin UI reads from the same domain model that powers the API.
- `src/components/content`
  Shows how content-type metadata becomes a dynamic editing surface.
- `prisma`
  Shows what persistence must preserve: identities, relations, revisions, audit logs, and tokens.
- `docs`
  Explains intended architecture and plugin direction.

## How data flows through the app
### Example 1: Read content from the public API
1. A request hits `src/app/api/[uid]/route.ts`.
2. The route extracts the content type identifier from the URL.
3. It calls `listEntries` in `src/lib/cms/store.ts`.
4. `store.ts` looks up the content-type definition, then delegates filtering / sorting / projection to `src/lib/cms/query.ts`.
5. The route returns a JSON response shaped for API consumers.

### Example 2: Create content through the API
1. A request hits `src/app/api/[uid]/route.ts` with `POST`.
2. The route calls `requirePermission` from `src/lib/server/cms-api.ts`.
3. `requirePermission` resolves the caller as either a session user or API token, then checks scopes / role permissions.
4. If authorized, the route calls `createEntry` in `store.ts`.
5. `store.ts` validates/coerces values, creates the draft entry, records an audit event, stores a revision snapshot, and triggers matching webhooks.

### Example 3: Open an entry in the admin UI
1. A page request hits `src/app/admin/content/[uid]/[entryId]/page.tsx`.
2. The page pulls the content-type definition, current entry, and revision list from `store.ts`.
3. It renders `EntryFormPreview`, which turns schema fields into display controls.
4. The page also renders revision history beside the main form view.

## Key concepts and invariants
- Content types drive everything.
  A content type defines field names, field kinds, and constraints. API behavior and admin rendering both depend on this metadata.
- Entries are lifecycle-managed objects, not plain JSON blobs.
  They have status, locale, timestamps, and revision history in addition to free-form values.
- Permissions are enforced at the route boundary.
  Routes do not trust the client. They resolve an actor, then authorize before mutating state.
- API tokens and user sessions are different actor types.
  Tokens use scopes; users use role permissions.
- Revisions and audit logs are part of the write path.
  Mutations are not just "update data"; they also produce history.
- The in-memory store is a stand-in for a future repository layer.
  It is not just a cache. It currently owns business logic and side effects.

## Where a junior dev should be careful
- Do not treat `values` on an entry like an untyped free-for-all.
  The surrounding metadata is the contract.
- Be careful when adding new permissions.
  A new action usually affects the RBAC map, route guards, and possibly token-scope logic.
- Watch for write operations that should also create revisions, audit records, or webhooks.
  It is easy to update data and forget the secondary responsibilities.
- Notice that the current store is process-local memory.
  That keeps the code easy to learn, but it hides problems that a real database would surface.
- Dynamic route params are part of the contract.
  `uid` is used to resolve a content model, not just to namespace URLs.

## Big picture risks / complexity hotspots
- `src/lib/cms/store.ts`
  This file concentrates many responsibilities: validation, mutation logic, side effects, and state persistence. It is a great learning file, but also the main refactor hotspot.
- Permission semantics
  The repo mixes role-based permission keys and token scopes. That boundary is easy to get subtly wrong.
- Dynamic schema behavior
  Once a system lets admins define models, validation and query behavior can become inconsistent unless contracts stay clear.
- Side effects inside core logic
  Webhook delivery and disk writes happen close to domain logic right now. That is simple, but it can become hard to reason about when the app grows.
- "Simulated production" gaps
  The shape is production-like, but some guarantees are not. For example, there is no transaction boundary across entry mutation, revision creation, and webhook enqueueing.

## Observed vs inferred summary
Observed from code:
- The app is full-stack Next.js.
- The domain layer is centered on content types, entries, roles, tokens, revisions, media, and webhooks.
- The current runtime is in-memory and seeded.

Inference / likely intent:
- The repo is structured to teach architecture first, with room to swap in Prisma-backed persistence later without redesigning the whole app.
