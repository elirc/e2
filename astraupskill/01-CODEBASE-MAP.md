# Code map and reading order

Read `src/app/api/[uid]/route.ts` first. Its GET handler (lines 7-22) awaits the dynamic `uid` parameter, copies the query, resolves the actor only when preview is requested, and removes unauthorized preview (`:13-19`) before calling `listEntries`. This placement matters: filtering after pagination could reveal an inaccurate total or return an empty page even when published entries exist. POST (`:24-46`) delegates identity to `requirePermission` before reading and validating the request body.

Continue with the sibling `src/app/api/[uid]/[id]/route.ts`. GET (`:14-27`) hides deleted entries from every actor and hides unpublished entries from callers lacking read permission — with a 404, so a hidden draft is indistinguishable from a missing one. PUT selects publish, unpublish, archive or ordinary update from the `?action=` query (`:34-87`); any other or missing action value falls through to an ordinary update. Publication failures are mapped to a 400 response; missing entries produce 404.

`src/lib/server/cms-api.ts` translates cookies and bearer tokens into a `RequestActor` (`resolveActor`, `:37-75`). Token scope and user permission are separate branches of `requirePermission` (`:77-105`): tokens are checked by the *verb* of the permission (`read`, or `create/update/delete/publish/archive` for `write`, anything for `manage`), users by the role table in `src/lib/cms/rbac.ts`. A write-only API token does not automatically gain preview access. `src/lib/config/env.ts:16` makes `x-demo-role` opt-in and disables it in production. Ordinary local sessions remain usable without that header.

## Where state lives

| Module | Owns | Key lines |
|---|---|---|
| `src/lib/cms/store.ts` | The single in-memory store (users, sessions, content types, entries, revisions, media, tokens, webhooks, deliveries, audit log, plugins) and every mutation | store creation `:67-84`; entry commands `:269-441`; auth `:443-509`; tokens `:511-560` |
| `src/lib/cms/entry-validation.ts` | Validating a candidate values map without touching the store | `validateEntryValues` `:19-70` |
| `src/lib/cms/query.ts` | Filtering, paging, sorting and the public DTO for list reads | `applyEntryQuery` `:49-118`; `coerceFieldValue` `:172-188` |
| `src/lib/cms/rbac.ts` | Role → permission table | `:3-48` |
| `src/lib/cms/security.ts` | PBKDF2 password hashing, SHA-256 for opaque tokens | `:7-28` |
| `src/lib/cms/demo-data.ts` | Seed records and demo credentials | |

This split makes it possible to test primitive conversions independently and still test actual HTTP entry points. `tests/cms-boundaries.test.ts` does both.

## Things that are easy to misread

- `getStoreSnapshot()` (`store.ts:88`) returns the live store object, not a copy, and so do `listContentTypes`, `listApiTokens` and friends (`:92-96`). The admin pages read through these. Trusted server code can mutate the result; do not hand these objects to new callers as an unrestricted write API.
- Public *list* projections are detached: `selectFields` deep-clones `attributes` (`query.ts:142`). Single-entry GET returns the stored record object itself through `NextResponse.json`, which serializes it, so callers over HTTP still cannot mutate it.
- `prisma/schema.prisma` describes an intended future model; nothing imports a Prisma client.

The source snapshots under this course preserve the original files for comparison. Existing onboarding docs under `docs/onboarding/` describe the larger scaffold; this course focuses on changed request and state boundaries.

## Source excerpt

From [src/app/api/[uid]/route.ts](../src/app/api/%5Buid%5D/route.ts) (lines 7-22).

```ts
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const { uid } = await context.params;
  const query = new URLSearchParams(request.nextUrl.searchParams);
  if (query.get("publicationState") === "preview") {
    const actor = resolveActor(request);
    const canPreview = actor?.kind === "token"
      ? actor.scopes.includes("read") || actor.scopes.includes("manage")
      : actor?.kind === "user" && canPerform(actor.user.id, "entries:read");
    if (!canPreview) query.delete("publicationState");
  }
  const result = listEntries(uid, query);
  return result ? json(result) : notFound("Content type not found.");
}
```

The same `canPreview` expression is duplicated in `src/app/api/[uid]/[id]/route.ts:22-24`. If you change the rule, change both — or better, extract it.

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
