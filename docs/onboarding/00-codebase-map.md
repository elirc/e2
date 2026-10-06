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
- `src/lib/config/env.ts`
  Reads `CMS_*` environment variables. The one that changes runtime behavior is `demoRoleAuthEnabled` (`env.ts:16`), which is off by default and always off in production.
- `tests/cms-boundaries.test.ts`
  The only test file: 34 Vitest cases covering route visibility, validate-before-mutate, and query contracts. It needs `npm ci`, because `vitest` and `next` are dependencies.
- `prisma`
  A design document for future persistence. Nothing in `src` imports Prisma, and `package.json` does not depend on it.
- `scripts/cms.mjs`
  A small CLI behind `npm run cms:create-type`, `cms:types` and `cms:export-models`.
- `docs`
  Product and architecture notes. These explain the intended shape of the system and help connect code decisions to product goals.

## Major runtime boundaries
- UI
  Next.js page components under `src/app`.
- API
  Route handlers under `src/app/api`.
- Domain services
  `src/lib/cms/store.ts`, with `entry-validation.ts` (candidate validation) and `query.ts` (list filtering and projection).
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
2. The route awaits the `uid` param. If the query asks for `publicationState=preview` and the caller is not a read/manage token or a user with `entries:read`, the route deletes that parameter (`route.ts:13-19`).
3. It calls `listEntries` in `src/lib/cms/store.ts`.
4. `store.ts` looks up the content-type definition, then delegates filtering / sorting / projection to `src/lib/cms/query.ts`. Only `published` entries survive unless preview was kept. `meta.total` is counted before paging.
5. The route returns `{ data, meta }`. Each item's `attributes` is a deep clone (`query.ts:142`).

### Example 2: Create content through the API
1. A request hits `src/app/api/[uid]/route.ts` with `POST`.
2. The route calls `requirePermission` from `src/lib/server/cms-api.ts`.
3. `requirePermission` resolves the caller as either a session user or API token, then checks scopes / role permissions.
4. If authorized, the route calls `createEntry` in `store.ts`.
5. `store.ts` checks the locale, then asks `entry-validation.ts` to build a validated candidate. Only if that succeeds does it insert the draft, push a revision, record an audit event, and then `await` each matching webhook delivery in turn (`store.ts:269-314`). A rejected payload returns 400 and changes nothing.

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
- Permissions are enforced at the route boundary, **where a route chooses to**.
  Content, content-type, media, token and webhook routes call `requirePermission` before mutating. The auth routes (`register`, `forgot-password`, `reset-password`) are anonymous. The admin pages under `src/app/admin` read the store with no session check at all. See `docs/onboarding/02-review-checklists.md` for the consequences.
- API tokens and user sessions are different actor types.
  Tokens use scopes; users use role permissions.
- Revisions and audit logs are part of the write path.
  Mutations are not just "update data"; they also produce history.
- Validate before mutate.
  Entry writes build a candidate first; rejected input leaves entries, revisions and audits identical (asserted with whole-store snapshots in the tests).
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
