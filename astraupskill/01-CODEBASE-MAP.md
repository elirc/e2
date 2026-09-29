# Code map and reading order

Read `src/app/api/[uid]/route.ts` first. Its GET handler awaits the dynamic uid parameter, copies the query, resolves the actor only when preview is requested, and removes unauthorized preview before calling listEntries. This placement matters: filtering after pagination could reveal an inaccurate total or return an empty page even when published entries exist. POST delegates identity to requirePermission before reading and validating the request body.

Continue with the sibling `[id]/route.ts`. GET hides deleted entries from every actor and hides unpublished entries from callers lacking read permission. PUT selects publish, unpublish, archive or ordinary update. Publication failures are mapped to a 400 response before JSON serialization; missing entries produce 404. These route modules export only supported HTTP handlers, matching the installed Next documentation.

`src/lib/server/cms-api.ts` translates cookies and bearer tokens into RequestActor. Token scope and user permission are separate branches. A write-only API token does not automatically gain preview access. `src/lib/config/env.ts` makes x-demo-role opt-in and disables it in production. Ordinary local sessions remain usable without that header.

`src/lib/cms/store.ts` owns entries, content types, revisions and audit logs. `entry-validation.ts` validates a candidate without mutating these collections. `query.ts` handles filtering, paging, sorting and public projections. This split makes it possible to test primitive conversions independently and still test actual HTTP entry points. The `tests/cms-boundaries.test.ts` suite does both.

The source snapshots under this course preserve the original files for comparison. Existing docs describe the larger scaffold; this course focuses on changed request and state boundaries. Store accessors used by trusted server code still expose mutable state, so do not export those objects to new callers as an unrestricted write API. Public list projections now clone nested values.

## Source excerpt

From [src/app/api/[uid]/route.ts](../src/app/api/%5Buid%5D/route.ts). The surrounding imports and setup are in the linked file.

```ts
import type { NextRequest } from "next/server";

import { createEntry, listEntries } from "@/lib/cms/store";
import { badRequest, json, notFound, requirePermission, resolveActor } from "@/lib/server/cms-api";
import { canPerform } from "@/lib/cms/store";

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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
