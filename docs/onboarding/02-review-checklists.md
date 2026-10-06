# Review Checklists

Each section lists what to look for in a change, then **In this repo** items: places where the current code already gets that point wrong or only partly right, with file:line evidence. Use the second list to calibrate. If a change touches one of those spots, the review should say whether it improves or worsens it.

## Business logic / services
What to look for:
- Does every entry write validate a candidate *before* mutating (`validateEntryValues`, `src/lib/cms/entry-validation.ts:19-70`)?
- Does every successful write also produce its revision (`pushRevision`) and audit record (`recordAudit`)?
- Are lifecycle rules enforced in the store, not only in a route?

In this repo:
- `archiveEntry` (`src/lib/cms/store.ts:408-422`) and `deleteEntry` (`393-406`) write an audit record but no revision, and they do not bump `version`. History cannot show who archived an entry or what it looked like at that point.
- `deleteEntry` has no state guard, so deleting an already-deleted entry moves `deletedAt` forward.
- `restoreRevision` (`424-441`) is exported but unused. It also lacks the archived/deleted guard that `updateEntry` has (`329`), and it skips validation against the current schema.
- `deleteContentType` (`183-190`) leaves that type's entries orphaned in `store.entries`.

## API routes / controllers
What to look for:
- Is `requirePermission` called before the body is read or anything is mutated?
- Is the body shape checked at the route, and are errors mapped consistently (400 validation, 401 anonymous, 403 forbidden, 404 missing)?
- Does any route copy a request field into a role, a file path, or an `Object.assign`?

In this repo:
- `POST /api/admin/auth/register` (`src/app/api/admin/auth/register/route.ts:6-18`) is anonymous and passes `body.role` through unchanged. Anyone can create an `admin` account.
- `PATCH /api/admin/content-types/[uid]` hands the raw body to `updateContentType`, which `Object.assign`s it (`store.ts:178`). That lets a request rewrite `uid` and `id`.
- `PUT /api/[uid]/[id]` with an unrecognized `?action=` silently performs a value update (`src/app/api/[uid]/[id]/route.ts:70`).
- An unknown content type is 404 on `GET /api/[uid]` but 400 on `POST /api/[uid]`, because `createEntry` returns it as an `{ error }`.

## Auth / permissions / security-sensitive paths
What to look for:
- Is the token-scope mapping specific enough for the action?
- Are reset tokens, session tokens and secrets hashed at rest, single-use and time-limited?
- Does any response or page reveal a secret?

In this repo:
- Token scopes are checked by verb only (`src/lib/server/cms-api.ts:86-97`). A `write` token therefore passes `contentTypes:delete`, which only the admin role holds.
- `POST /api/admin/auth/forgot-password` returns the reset token in its JSON body as `previewToken` (`store.ts:495`). Combined with `reset-password`, that is an anonymous takeover of any account whose email is known.
- `resetPassword` never checks `resetExpiresAt` (`store.ts:498-509`). The reset token is also stored in plaintext (`492`).
- Pages under `src/app/admin` have no session check. `src/app/admin/layout.tsx` just returns `children`, and the content pages show drafts and deleted entries straight from the store.
- The admin password is printed on `/` and `/setup` (`src/app/page.tsx:35-36`).
- Webhook "signatures" are the raw shared secret in a header (`store.ts:217`).
- `verifyPassword` compares with `===` (`src/lib/cms/security.ts:19`).

Done correctly here, as a model to copy:
- API tokens and sessions are stored only as SHA-256 hashes, and the plaintext is shown once (`store.ts:449-458`, `517-534`).
- The `x-demo-role` shortcut is opt-in and production-disabled (`src/lib/config/env.ts:16`).
- Preview visibility uses the same rule in the list and item routes, and returns 404 rather than 403 for hidden drafts.

## Async code / side effects
What to look for:
- What happens to the core write if a side effect fails or hangs?
- Are side effects awaited inside the request when they could be queued?

In this repo:
- `triggerWebhook` awaits each delivery sequentially inside the request (`store.ts:239-258`). The response waits on every subscriber's HTTP latency, and `fetch` has no timeout.
- A failed delivery gets a `nextAttemptAt`, but nothing ever reads that field to retry (`store.ts:235`).
- Webhook URLs are not restricted, so the server will POST to any host, including internal addresses (`createWebhook`, `562-576`). That is a server-side request forgery (SSRF) risk.
- Media uploads join the client file name into a disk path without sanitizing it (`store.ts:616-619`). A name containing `../` escapes `public/uploads`. There is also no size or MIME limit.

## Database schema and persistence logic
What to look for:
- Does a change assume the Prisma schema is live? It is not. Nothing imports a Prisma client.
- Which invariants would need a DB constraint once persistence exists?

In this repo:
- `uid` and `apiId` uniqueness exist only in the schema. At runtime, `createContentType` accepts duplicates, and the newest one shadows the old (`store.ts:104-107`, `162`).
- `version` increments are not compare-and-set. Once writes are async against a database, two concurrent updates to the same entry would both read version N.

## Frontend / UI
What to look for:
- Does a component assume a field (such as `title`) exists for every content type?
- Is a placeholder action presented as if it works?

In this repo:
- `EntryFormPreview` falls back to a read-only `<input>` for any field type it does not special-case (`src/components/content/entry-form-preview.tsx:43-54`). Its action buttons are not wired.

## Types, contracts, validation
What to look for:
- Is a TypeScript `Omit`/`Pick` being relied on as if it were runtime validation?
- Does a new permission string get both a grant (in `rbac.ts`) and a check (in a route)?

In this repo:
- `updateContentType`'s parameter type omits `uid`, but the route passes `any` JSON, so the omission enforces nothing.
- Editors are granted `webhooks:read` (`src/lib/cms/rbac.ts:36`), but no route checks it.

## Tests and coverage
What exists: `tests/cms-boundaries.test.ts`, 34 Vitest cases. They call the real route handlers with `NextRequest`, stub `fetch`, and restore a deep-cloned store before each test (`20-24`). They cover preview visibility, validate-before-mutate, and query paging and sorting.

What is missing (each item is a known weakness above):
- auth routes (register, forgot-password, reset-password)
- token scope versus content-type routes
- the media upload path
- webhook failure and timeout behavior
- the unauthenticated admin pages
- `deleteEntry` and `archiveEntry` history
