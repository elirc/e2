# `src/lib/cms/store.ts`

## What This File Is For
This file is the domain service layer and the only persistence layer the running app has: an in-memory object on `globalThis` (`store.ts:67-84`). Every API route and every admin page reads or mutates this object. `prisma/schema.prisma` is not used at runtime.

## Why This File Matters
Almost every behavior a user can observe passes through here: entry lifecycle, revisions, audit records, webhook deliveries, login sessions, password resets, API tokens and media writes. If you understand this file and `src/lib/server/cms-api.ts`, you understand the request path.

## Key Exports / Main Units
- Accessors: `getStoreSnapshot`, `getContentType`, `getEntry`, `listEntries`, `listContentTypes`, `listAuditLogs`, `listApiTokens`, `listWebhooks`, `listWebhookDeliveries`, `listRevisions` (`store.ts:88-118`, `260-267`). Despite the names, these return **live references** into the store, not copies. Only `listEntries` returns detached data, because `query.ts:142` clones each projection.
- Auth: `authenticateLocalUser`, `registerInvitedUser`, `requestPasswordReset`, `resetPassword` (`store.ts:443-509`), `resolveApiToken` (`548-560`), `resolveSession` (`651-662`).
- Content model: `createContentType`, `updateContentType`, `deleteContentType` (`148-190`).
- Entry lifecycle: `createEntry`, `updateEntry`, `publishEntry`, `unpublishEntry`, `deleteEntry`, `archiveEntry` (`269-422`). `restoreRevision` (`424-441`) is exported but no route or page calls it.
- Platform: `issueApiToken`, `revokeApiToken`, `createWebhook`, `testWebhook`, `createMediaAsset`, `recordAudit`.
- `canPerform` (`664-671`): user id to `can(role, permission)` from `rbac.ts`.

## How It Works
Value validation no longer lives here. `createEntry`, `updateEntry` and `publishEntry` call `validateEntryValues` from `src/lib/cms/entry-validation.ts` (imported at `store.ts:48`) and return `{ error }` *before* touching the store.

`createEntry` (`269-314`):
1. Resolve the content type by `uid` or `apiId` (`getContentType`, `104-107`).
2. Reject unknown locales, and non-default locales on non-localized types (`280-283`).
3. Validate the values into a fresh candidate map (`284-287`).
4. Insert a draft with `version: 1` (`289-306`), then `pushRevision` (`307`), `recordAudit` (`308`), and `await triggerWebhook("entry.created")` (`312`).

`updateEntry` (`316-346`) merges `{ ...entry.values, ...rawValues }` before validating (`330`), so omitted fields keep their old values. It refuses archived or deleted entries (`329`).

`publishEntry` (`348-373`) refuses archived and deleted entries (`355`) and re-validates the current values against the **current** content type (`356-357`). That means a field made required after the draft was written blocks publication. Publishing an already-published entry returns it unchanged (`358`).

`unpublishEntry` returns `null` (the route turns that into 404) for archived or deleted entries (`381`). `deleteEntry` (`393-406`) has **no** state guard: it soft-deletes from any status, including an already-deleted entry.

Webhooks: `triggerWebhook` (`239-258`) loops over matching active webhooks and **awaits each HTTP delivery in sequence inside the request**. `attemptWebhookDelivery` (`204-237`) sends the raw `webhook.secret` as the `x-northstar-signature` header (`217`) instead of an HMAC. On failure it computes `nextAttemptAt` (`235`). Nothing ever reads that field to retry. The admin dashboard only displays it (`src/app/admin/page.tsx:54`).

## How It Connects To Other Files
- `demo-data.ts`: `seedStore` deep-clones every seed collection (`69-81`).
- `entry-validation.ts`: candidate validation for entry writes.
- `query.ts`: `applyEntryQuery` for `listEntries`; `listResult` for `listMedia`.
- `security.ts`: password hashing and opaque-token hashing.
- `rbac.ts`: `can`, via `canPerform`.
- `src/lib/server/cms-api.ts`: calls `resolveApiToken`, `resolveSession`, `canPerform`.
- Admin pages under `src/app/admin`: call accessors directly, with no session check (see Code Review Lens).

## Important Design Choices
- **One module, many roles.** Repository, service, policy and side-effect adapter all live here. That makes the module easy to trace but makes it the main refactor hotspot.
- **Validate before mutate.** All three entry writes build a candidate first, so a rejected write leaves entries, revisions and audits untouched. `tests/cms-boundaries.test.ts:76-129` checks this with whole-store snapshots.
- **Process-local singleton.** A restart loses all writes. Two server processes would each have their own store.

## Things A Junior Dev Should Notice
- No mutation is atomic with its side effects. In `createEntry`, the entry, revision and audit are committed before the webhook `await`. A slow webhook delays the HTTP response but cannot roll the write back.
- `createMediaAsset` (`606-649`) writes `path.join(process.cwd(), env.uploadDir, input.fileName)` (`616-619`), where `fileName` is the client-supplied multipart file name (`src/app/api/admin/media/route.ts:32`). Nothing rejects `../` segments, and no size or MIME limit exists.
- `resetPassword` (`498-509`) finds the user by token but never compares `resetExpiresAt` with the clock. `requestPasswordReset` (`486-496`) stores the reset token in plaintext on the user record and returns it as `previewToken`.
- `registerInvitedUser` (`461-484`) accepts whatever `role` the caller sends.
- `updateContentType` (`171-181`) uses `Object.assign(contentType, patch)`, where `patch` is the raw PATCH body. Its TypeScript type omits `uid`, but nothing enforces that at runtime, so a request can rename `uid` and orphan that type's entries.
- `deleteContentType` (`183-190`) leaves that type's entries in `store.entries`.
- `authenticateLocalUser` (`443-459`) and `resolveSession` (`651-662`) ignore `user.status`.

## Code Review Lens
Focus on:
- validate-then-mutate ordering in every new write path
- whether a new write path also creates its revision and audit records (`archiveEntry` and `deleteEntry` create no revision)
- whether a new accessor hands live store objects to a caller that could mutate them
- any field taken from a request body that reaches `Object.assign`, a file path, or a role
