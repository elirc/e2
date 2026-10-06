# Practice: predict, then prove

Part A runs on a fresh clone with **no `npm install`**. Part B extends the Vitest suite and needs `npm ci` first.

## Part A setup

`query.ts`, `rbac.ts` and `security.ts` in `src/lib/cms/` import only types or `node:` built-ins, so Node can load them directly. Create `practice/cms.practice.ts` at the repo root (the `.practice.ts` name keeps Vitest from collecting it) and run it with:

```
node --experimental-strip-types --test practice/cms.practice.ts
```

Start the file with this header. The four entries are a tiny fixture for `applyEntryQuery`: two published, one draft, one deleted.

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { applyEntryQuery, coerceFieldValue } from "../src/lib/cms/query.ts";
import { can, rolePermissions } from "../src/lib/cms/rbac.ts";
import { hashPassword, verifyPassword, hashOpaqueToken, createPlainToken } from "../src/lib/cms/security.ts";

const type = { uid: "api::note.note", fields: [] } as any;
const entry = (id: string, status: string, values: Record<string, unknown>, extra = {}) => ({
  id, contentTypeUid: "api::note.note", locale: "en", status, version: 1, createdBy: "t", updatedBy: "t",
  createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", publishedAt: null, archivedAt: null,
  deletedAt: null, values, ...extra,
}) as any;
const entries = [
  entry("a", "published", { title: "2024 report", rank: 2 }),
  entry("b", "published", { title: "Spring launch", rank: 10 }),
  entry("c", "draft", { title: "Draft plan", rank: 1 }),
  entry("d", "deleted", { title: "Gone", rank: 3 }),
];
```

Import paths need the explicit `.ts` extension because Node, unlike the bundler, does not guess extensions.

---

### Exercise 1 — Read the role table (easy)

**Goal.** Without running anything, list which roles can publish entries, and whether `service` can delete or `author` can publish. Then prove it.

**Hints.** `src/lib/cms/rbac.ts:3-48`. `can(role, permission)` is a plain `includes` on that table (`:50-51`). Iterate `Object.keys(rolePermissions)`.

**Check.** A test asserting the publishers are exactly `["admin", "editor"]`, `can("service", "entries:delete") === false` and `can("author", "entries:publish") === false` passes.

### Exercise 2 — Public versus preview, and when the total is counted (easy-medium)

**Goal.** Show that the public projection excludes drafts and deleted entries, that `meta.total` is computed *before* paging, that preview includes drafts but never deleted entries, and that absurd paging input is clamped.

**Hints.** `query.ts:57-60` (paging), `:75-79` (publication state), `:112-114` (total, then slice). Pass the query as a plain object, e.g. `{ pageSize: "1" }`.

**Check.** With `{ pageSize: "1" }`: `meta.total === 2` and `data.length === 1`. With `{ publicationState: "preview" }`: IDs are `a`, `b`, `c`. With `{ pageSize: "5000", page: "abc" }`: `meta.pageSize === 100` and `meta.page === 1`.

### Exercise 3 — Filters that cannot match (medium)

**Goal.** `filters[title]=spring` finds "Spring launch". Predict what `filters[title]=2024` returns against "2024 report", then explain the result from the code.

**Hints.** `normalizeValue` (`query.ts:27-32`) runs on every filter value *before* the comparison at `:85-92`. What type does `"2024"` become, and which branch of the comparison does that select?

**Check.** A test asserting `filters[title]=spring` returns `["b"]`, `filters[title]=2024` returns `meta.total === 0`, and `filters[rank]=10` returns `["b"]` passes. Write one sentence on how you would fix it without breaking the `rank` case.

### Exercise 4 — Sorting mixed types (medium)

**Goal.** Predict the order for `sort=rank:asc`, `sort=title:asc`, and for a field that holds the number `9` in one entry and the string `"10"` in another.

**Hints.** `query.ts:95-110`: numbers compare numerically only if *both* sides are numbers; otherwise both become strings and use `localeCompare`. Ties fall back to `id`.

**Check.** `rank:asc` gives `["a", "b"]`; `title:asc` gives `["a", "b"]`; the mixed pair sorts `"10"` before `9` (`["y", "x"]` in the reference solution).

### Exercise 5 — The coercion table (medium)

**Goal.** Fill in a table of `coerceFieldValue(value, type)` results before running it: `"0"`/number, `" "`/number, `Infinity`/number, `"yes"`/boolean, `'"s"'`/json, `"{bad"`/json, `"anything"`/date.

**Hints.** `query.ts:172-188`. Only `number`, `boolean` and `json` have cases; everything else hits `default`. Which of these would `validateEntryValues` still reject later, and on which line of `entry-validation.ts`?

**Check.** A test with `assert.equal` / `assert.throws` for each of the seven rows passes, including `coerceFieldValue("anything", "date") === "anything"`.

### Exercise 6 — What a stored password and an API token look like (medium-hard)

**Goal.** Characterize `hashPassword`, `verifyPassword`, `createPlainToken` and `hashOpaqueToken` precisely enough that a regression in any of them would fail your test.

**Hints.** `src/lib/cms/security.ts`. The stored format is `salt:derivedKey` in hex; how many hex characters does a 16-byte salt and a 64-byte key produce? `createPlainToken` uses 18 random bytes. Two calls to `hashPassword` with the same password should differ — why? Also try a stored hash with no colon.

**Check.** A test asserting the stored hash matches `/^[0-9a-f]{32}:[0-9a-f]{128}$/`, the right password verifies and a wrong one does not, a colon-less stored value returns `false`, two hashes of the same password differ, a `cms` token matches `/^cms_[0-9a-f]{36}$/`, and `hashOpaqueToken` is deterministic, passes.

---

## Part B: extend the Vitest suite (needs `npm ci`)

These were the original three exercises. They use the fixtures and `token(scopes)` helper at the top of `tests/cms-boundaries.test.ts:12-24`. They were not re-run for this revision because the suite needs installed dependencies.

### Exercise 7 — A bounded number field

**Goal.** Add an optional `rating` field (number, min 0, max 5) to a *cloned* content-type fixture and test 0, 5, -1, 6, `"3"`, `" "`, `true` and `Infinity`.

**Hints.** Predict which inputs normalize and which are rejected before running. Do not change the seeded content type. Pass one invalid candidate through `createEntry` and compare a deep store snapshot.

**Check.** `npm test -- -t rating` passes with assertions on both `errors` and the normalized `values`, and the invalid `createEntry` call leaves `store` deep-equal to its snapshot.

### Exercise 8 — The read matrix

**Goal.** Give a `manage` token and a `write`-only token the same draft detail URL and preview collection URL. Then mark the draft deleted and repeat.

**Hints.** Keep a published control record so "hide everything" cannot satisfy the test. The rule is in `src/app/api/[uid]/[id]/route.ts:22-25`.

**Check.** The manage token sees the draft; the write token sees what an anonymous caller sees; neither sees the deleted entry; the published control is visible to all three.

### Exercise 9 — Publish after a schema change, over HTTP

**Goal.** Repeat the service-level regression at `tests/cms-boundaries.test.ts:107-129` through the real `PUT` route with `?action=publish`.

**Hints.** Take the store snapshot *after* adding the required field, so you only measure publication's effect. Fix the draft with an ordinary PUT, publish, then publish again.

**Check.** First publish returns 400 and leaves the store deep-equal; after the fix it returns 200; the second publish adds no revision or audit row.

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
