# Trace a preview read and a rejected publication

Trace A begins with GET /api/article?publicationState=preview&pageSize=1 and no credentials. Predict the handler's result before execution. The uid resolves to the article content type (`getContentType` matches `uid` *or* `apiId`, `src/lib/cms/store.ts:104-107`). `resolveActor` (`src/lib/server/cms-api.ts:37-75`) finds no bearer header, no session cookie and no enabled demo role, and returns null, so the handler removes preview from its copied query (`src/app/api/[uid]/route.ts:18`). `listEntries` (`store.ts:260-267`) passes the store and type to `applyEntryQuery`. That function filters to published entries (`src/lib/cms/query.ts:75-79`) before calculating total (`:112`) and before selecting the one requested item (`:113-114`). The response therefore describes the public collection, not a page selected from drafts and subsequently filtered.

Repeat the trace with a valid read token. Token resolution checks its stored hash, revocation and expiration (`store.ts:548-560`). The handler retains preview because read scope is allowed. Deleted entries are still removed by the preview filter. A write-only token follows the anonymous visibility outcome; it is not equivalent to a read token. At each branch, record the actor kind, effective publicationState, total and returned IDs.

Trace B begins with a draft that was valid when created. An administrator changes its type by adding a required field. A caller now sends a publish request. `requirePermission(request, "entries:publish")` first establishes permission to publish (`src/app/api/[uid]/[id]/route.ts:37`). `publishEntry` (`store.ts:348-373`) obtains the current entry and current type, checks lifecycle (`:355`), and validates the values against that current definition (`:356-357`). The missing field produces an error. The route responds with 400; status, version, timestamps, revisions, audits and webhook deliveries remain unchanged.

Now supply the field through an accepted update and retry publication. The successful path changes status and metadata, snapshots the values, records the audit and attempts webhook fan-out (`store.ts:358-372`). `triggerWebhook` (`:239-258`) awaits each delivery in turn, so the HTTP response waits for every subscribed endpoint. This last action is outside a durable transaction: the in-memory mutation is not rolled back by an external delivery failure. Explain that boundary without claiming a database guarantee.

Finish by tracing a public query result back to its source entry. Change one nested result value in a test. The clone breaks object identity with the store, so this change cannot bypass createEntry or updateEntry. Draw the two distinct object graphs and label which one is authoritative within this single process.


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
