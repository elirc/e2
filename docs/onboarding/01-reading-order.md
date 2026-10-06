# Reading Order

## Why this reading order
The repo is easiest to understand if you move from vocabulary, to core logic, to request boundaries, and only then into UI composition. If you start with route handlers or pages before learning the domain model, a lot of the code will feel accidental when it is actually following a consistent shape.

## Stage 1: Learn the vocabulary and the target data model
Read:
- `prisma/schema.prisma`
- `src/lib/cms/contracts.ts`
- `src/lib/cms/rbac.ts`

Why this stage comes first:
- These files tell you what the app believes exists: users, roles, content types, entries, revisions, tokens, media, and webhooks.
- They also show what "correctness" means in this codebase.

What to learn:
- Which concepts are first-class.
- Which fields are metadata versus business content.
- How permission names are represented.
- How the in-memory contracts line up with the Prisma schema.

Checkpoint:
- After this stage, you should understand what an entry is, what a content type is, and how the app names permissions.

## Stage 2: Learn the security and actor model
Read:
- `src/lib/cms/security.ts`
- `src/lib/server/cms-api.ts`
- `src/lib/config/env.ts` (only `demoRoleAuthEnabled`, line 16, matters at runtime)
- `src/app/api/admin/auth/local/route.ts`
- `src/app/api/admin/auth/register/route.ts` and `forgot-password/route.ts`. These are the anonymous routes, so compare them with the guarded ones.

Why this stage comes second:
- Before tracing business flows, you need to know who is allowed to do what and how the app identifies callers.

What to learn:
- How passwords and opaque tokens are handled.
- How route handlers distinguish user sessions from API tokens.
- Where permission checks happen, and which routes skip them.

Checkpoint:
- After this stage, you should understand how a request becomes an "actor" and where authorization decisions live.

## Stage 3: Learn the core domain engine
Read:
- `src/lib/cms/demo-data.ts`
- `src/lib/cms/query.ts`
- `src/lib/cms/entry-validation.ts`
- `src/lib/cms/store.ts`

Why this stage comes third:
- This is where most of the business logic lives right now.
- `store.ts` only makes sense once you already know the data model and auth boundary.

What to learn:
- How content types and entries are seeded.
- How list filtering / sorting / projection work.
- How `validateEntryValues` separates an omitted field (gets its default) from an explicit `null` (clears it).
- How write paths also create revisions, audit logs, and webhook deliveries.
- Which responsibilities are mixed together today.

Checkpoint:
- After this stage, you should be able to explain what happens when an entry is created, updated, published, or deleted.

## Stage 4: Learn the public and admin API patterns
Read:
- `src/app/api/[uid]/route.ts`
- `src/app/api/[uid]/[id]/route.ts`
- `src/app/api/admin/content-types/route.ts`

Why this stage comes fourth:
- These routes are thin on purpose. They show how the project wants HTTP code to look: authorize, validate, delegate, respond.

What to learn:
- Which checks belong in routes versus the domain layer.
- How dynamic content routes are built.
- How action-style mutations like `?action=publish` are represented.

Checkpoint:
- After this stage, you should be able to trace a request from URL to domain operation and back to JSON.

## Stage 5: Learn how the admin UI reads the domain model
Read:
- `src/app/admin/content/[uid]/[entryId]/page.tsx`
- `src/components/content/entry-form-preview.tsx`
- Optionally skim `src/app/admin/page.tsx` and `src/app/page.tsx`

Why this stage comes last:
- The UI here is easier to understand once you already know what the server is returning and why.

What to learn:
- How content-type metadata becomes a dynamic editing surface.
- How page-level components compose domain reads into an admin experience.
- What is currently "preview UI" versus fully wired behavior.

Checkpoint:
- After this stage, you should understand how one entry and its revision history appear in the admin surface.

## Suggested tracing exercises
### Trace one request from entry point to persistence
- Start at `src/app/api/[uid]/route.ts` `POST`.
- Follow the call into `createEntry` in `store.ts`.
- Write down each side effect that happens besides "a new entry exists".

### Trace one permission check through the stack
- Start at `src/app/api/admin/content-types/route.ts`.
- Follow `requirePermission`.
- Then follow either `resolveSession` or `resolveApiToken`.
- Finish at `canPerform` and `rbac.ts`.

### Trace one UI action through server-owned state
- Start at `src/app/admin/content/[uid]/[entryId]/page.tsx`.
- See where the page gets the entry and revisions.
- Then inspect how `EntryFormPreview` decides what to render based on field type.

### Trace one dynamic-schema behavior
- Start with `contracts.ts` and a field definition such as `relation`, `json`, or `richText`.
- Follow how `query.ts` and `entry-form-preview.tsx` react to that field metadata.

### Trace one contract into the test file
- `tests/cms-boundaries.test.ts` shows each contract above as an assertion. Running it needs `npm ci`.

## Reading habits that will help
- Keep a scratchpad of invariants.
  Example: "every content mutation should probably touch audit / revision / maybe webhook."
- Notice where code is generic versus special-case.
  Generic code is more fragile when you add new field types or lifecycle states.
- Separate what is implemented from what is implied.
  This repo intentionally has "future production" structure in a "current learning" runtime.

## What not to over-focus on at first
- Styling details in the UI.
- Tailwind utility choices.
- Low-signal config files.
- Small presentational components like status badges or summary cards.

Those files matter eventually, but they will not teach you the architecture as quickly as the domain and route files.
