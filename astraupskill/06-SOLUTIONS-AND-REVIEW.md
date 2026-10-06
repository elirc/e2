# Solutions and review criteria

Part one gives reference solutions. The Part A tests below were run against the code as committed, with no `node_modules`, from a `practice/` folder at the repo root: 6 of 6 passed. Part B solutions are described in prose because they need the installed Vitest suite. Part two is a senior review of what the fix pass left behind.

## Part one: Part A solutions

All tests assume the header from [05-PRACTICE](05-PRACTICE.md#part-a-setup).

### Exercise 1

```ts
test("ex1: role matrix", () => {
  const publishers = Object.keys(rolePermissions).filter((r) => can(r as any, "entries:publish"));
  assert.deepEqual(publishers.sort(), ["admin", "editor"]);
  assert.equal(can("service", "entries:delete"), false);
  assert.equal(can("author", "entries:publish"), false);
});
```

This is the *user* side of authorization. A `write` API token would pass `entries:publish` too, because tokens are judged by verb (see finding 3).

### Exercise 2

```ts
test("ex2: public vs preview, totals before paging, clamped paging", () => {
  const pub = applyEntryQuery(entries, type, { pageSize: "1" });
  assert.equal(pub.meta.total, 2);
  assert.equal(pub.data.length, 1);
  const preview = applyEntryQuery(entries, type, { publicationState: "preview" });
  assert.deepEqual(preview.data.map((e) => e.id).sort(), ["a", "b", "c"]);
  const clamped = applyEntryQuery(entries, type, { pageSize: "5000", page: "abc" });
  assert.equal(clamped.meta.pageSize, 100);
  assert.equal(clamped.meta.page, 1);
});
```

`applyEntryQuery` trusts its caller about preview. The route is what removes `publicationState` for unauthorized callers, which is why the route tests in the Vitest suite matter as much as this one.

### Exercise 3

```ts
test("ex3: numeric-looking filter values never substring-match strings", () => {
  assert.deepEqual(applyEntryQuery(entries, type, { "filters[title]": "spring" }).data.map((e) => e.id), ["b"]);
  assert.equal(applyEntryQuery(entries, type, { "filters[title]": "2024" }).meta.total, 0);
  assert.deepEqual(applyEntryQuery(entries, type, { "filters[rank]": "10" }).data.map((e) => e.id), ["b"]);
});
```

`normalizeValue("2024")` returns the number `2024`. The comparison then skips the case-insensitive substring branch (both sides must be strings) and falls through to `actual === expected`, which is `"2024 report" === 2024`. A fix is to normalize against the field's declared type (`contentType.fields`) instead of guessing from the string, or to keep the raw string and compare `String(actual)` when the stored value is a string.

### Exercise 4

```ts
test("ex4: sort is numeric for numbers and lexical otherwise", () => {
  assert.deepEqual(applyEntryQuery(entries, type, { sort: "rank:asc" }).data.map((e) => e.id), ["a", "b"]);
  assert.deepEqual(applyEntryQuery(entries, type, { sort: "title:asc" }).data.map((e) => e.id), ["a", "b"]);
  const mixed = [entry("x", "published", { v: 9 }), entry("y", "published", { v: "10" })];
  assert.deepEqual(applyEntryQuery(mixed, type, { sort: "v:asc" }).data.map((e) => e.id), ["y", "x"]);
});
```

Mixed types fall back to `String(a).localeCompare(String(b))`, and `"10" < "9"` lexically. Validation normally keeps a number field numeric, but a content-type change can leave old values of a different type in place.

### Exercise 5

```ts
test("ex5: coercion table", () => {
  assert.equal(coerceFieldValue("0", "number"), 0);
  assert.throws(() => coerceFieldValue(" ", "number"));
  assert.throws(() => coerceFieldValue(Infinity, "number"));
  assert.throws(() => coerceFieldValue("yes", "boolean"));
  assert.equal(coerceFieldValue('"s"', "json"), "s");
  assert.throws(() => coerceFieldValue("{bad", "json"));
  assert.equal(coerceFieldValue("anything", "date"), "anything");
});
```

`"anything"` survives coercion as a date but is rejected later by `Date.parse` in `src/lib/cms/entry-validation.ts:58`. Coercion and validation are deliberately separate steps.

### Exercise 6

```ts
test("ex6: password and opaque-token hashing", () => {
  const stored = hashPassword("correct horse");
  assert.match(stored, /^[0-9a-f]{32}:[0-9a-f]{128}$/);
  assert.equal(verifyPassword("correct horse", stored), true);
  assert.equal(verifyPassword("wrong", stored), false);
  assert.equal(verifyPassword("anything", "no-colon"), false);
  assert.notEqual(hashPassword("same"), hashPassword("same"));
  const plain = createPlainToken("cms");
  assert.match(plain, /^cms_[0-9a-f]{36}$/);
  assert.equal(hashOpaqueToken(plain), hashOpaqueToken(plain));
});
```

Two hashes of one password differ because each gets a fresh random salt. Opaque tokens use an unsalted SHA-256 instead, which is fine for 144-bit random secrets but would be wrong for passwords.

## Part one: Part B notes

- **Exercise 7.** Zero must survive because the validator tests presence and type, not truthiness. `"3"` normalizes to `3`; `" "`, `true` and `Infinity` fail coercion (`query.ts:175-178`); -1 and 6 fail `min`/`max` (`entry-validation.ts:53-55`).
- **Exercise 8.** Use the `token(scopes)` helper (`tests/cms-boundaries.test.ts:18`), which calls the real `issueApiToken`. The preview rule accepts `read` or `manage`; `write` falls through to the anonymous outcome. Both list and item routes must hide deleted entries. Do not add a production shortcut that treats any token as a reader to make the test pass.
- **Exercise 9.** Build a `NextRequest` with method `PUT` and `?action=publish`. Snapshot after the schema change. A successful correction uses an ordinary PUT before publication, preserving the ID and incrementing revisions only for accepted operations. The second publish hits the early `return entry` at `store.ts:358`.

Review a solution by tracing validation and mutation order. The test must reach the intended failure, not stop earlier because the token is invalid or the body is malformed. Error assertions should be accompanied by state assertions.

## Part two: senior review

Each finding below was checked by reading the cited lines. Findings 9 and 10 are also demonstrated by the Part A tests above. They are ordered by impact.

### 1. Self-registration accepts any role, and the response includes the password hash (high)

`POST /api/admin/auth/register` has no `requirePermission` call (`src/app/api/admin/auth/register/route.ts:6-18`). It passes `body.role` straight to `registerInvitedUser`, which despite its name checks no invitation and stores the role as given (`src/lib/cms/store.ts:461-484`). The function returns `{ data: user }` (`:483`), and the route serializes it with status 201, so the response body contains `passwordHash`. **Fix:** require `users:manage`, or a single-use invite record that fixes the role server-side; return a projection without credential fields.

### 2. Password reset hands the token to the requester and never expires it (high)

`requestPasswordReset` returns the reset token in the JSON response as `previewToken` (`store.ts:495`), to an anonymous caller (`src/app/api/admin/auth/forgot-password/route.ts:6-13`). It stores the token in plaintext on the user (`:492`). `resetPassword` (`:498-509`) looks the user up by token but never reads `resetExpiresAt`, and it does not invalidate the user's existing sessions. The "preview" is convenient for a demo; it means password reset is not an authentication boundary at all. **Fix:** deliver the token out of band, store only its hash, check expiry, and delete the user's sessions on reset.

### 3. Token scopes are checked by verb, not by resource (high)

`requirePermission` maps a token's scopes using only the part after the colon (`src/lib/server/cms-api.ts:86-97`). A `write` token therefore satisfies `contentTypes:create`, `contentTypes:update` and `contentTypes:delete` — permissions only the admin *role* holds (`src/lib/cms/rbac.ts:5-8`). A `read` token satisfies every `*:read`. **Fix:** give each scope an explicit permission list, the same way roles have one, and test the matrix.

### 4. Admin pages have no authentication (high)

`src/app/admin/layout.tsx` just returns `children`, and the admin pages read the live store directly (for example `src/app/admin/content/[uid]/page.tsx:14`), so drafts and deleted entries render for anyone who can reach the server. The demo admin password is printed on `/` and `/setup` (`src/app/page.tsx:35-36`, `src/app/setup/page.tsx:44-45`). **Fix:** resolve the session in the admin layout and redirect when absent.

### 5. Uploaded file names are used as filesystem paths (medium)

The media route passes the client-supplied `file.name` as `fileName` (`src/app/api/admin/media/route.ts:32`), and `createMediaAsset` joins it onto the upload directory and writes there (`store.ts:616-619`). Nothing strips directory separators or `..`, limits size, or checks the MIME type. **Fix:** generate the stored name server-side (an ID plus a whitelisted extension), keep the original name only as metadata, and enforce size/type limits before reading the body.

### 6. Content-type writes are unvalidated (medium)

`createContentType` (`store.ts:148-169`) spreads the request into a record without checking `uid` uniqueness or field definitions; the route only checks that `fields` is an array (`src/app/api/admin/content-types/route.ts:22`). `updateContentType` does `Object.assign(contentType, patch, ...)` with the raw body (`store.ts:178`); its TypeScript type omits `id` and `uid`, but nothing enforces that at runtime. Field `pattern` strings are compiled with `new RegExp` on every validation (`entry-validation.ts:46-48`), so a pathological pattern from an admin becomes a CPU cost on every entry write. `deleteContentType` (`:183-190`) leaves that type's entries in the store.

### 7. Lifecycle history is incomplete (medium)

`archiveEntry` (`store.ts:408-422`) and `deleteEntry` (`:393-406`) record an audit row but no revision, and do not bump `version`; `unpublishEntry` and `archiveEntry` fire no webhook while create/update/publish/delete do. `deleteEntry` has no state guard, so a second delete moves `deletedAt`. `restoreRevision` (`:424-441`) is exported but unused, and if wired up as is it would restore into archived or deleted entries without validating against the current schema.

### 8. Webhooks: raw secret as signature, serial delivery in the request, no retries (medium)

The `x-northstar-signature` header is the shared secret itself (`store.ts:217`), so any intermediary that logs headers learns it; an HMAC of the body is the usual design. `triggerWebhook` awaits each delivery in sequence inside the request (`:239-258`), so one slow endpoint delays every entry write. `nextAttemptAt` is computed with exponential backoff (`:235`), but nothing ever reads it — retries are displayed (`src/app/admin/page.tsx:54`) but never happen.

### 9. Filter values are typed by guesswork (low)

Exercise 3: `normalizeValue` (`query.ts:27-32`) turns any numeric-looking filter into a number, so text fields containing digits cannot be filtered by those digits.

### 10. Mixed-type sorting is lexical (low)

Exercise 4: `query.ts:103-109`.

### 11. Smaller notes

- Audit rows for content-type, token, webhook, media and registration events are attributed to a hard-coded `"Ada Maintainer"` regardless of who acted (`store.ts:163`, `179`, `188`, `482`, `531`, `544`, `572`, `643`). The audit log cannot answer "who did this?" for those events.
- `verifyPassword` compares hex strings with `===` (`src/lib/cms/security.ts:19`); `crypto.timingSafeEqual` is the standard choice.
- `PUT /api/[uid]/[id]` with an unrecognized `?action=` silently performs an ordinary update (`src/app/api/[uid]/[id]/route.ts:70`).
- An unknown content type is 404 on list GET but 400 on POST, because `createEntry` reports it as an `{ error }`.

### Done well, worth copying

- API tokens and sessions are stored only as SHA-256 hashes; the plaintext is returned once (`store.ts:449-458`, `517-534`).
- `x-demo-role` is opt-in and disabled in production (`src/lib/config/env.ts:16`).
- Preview visibility returns 404, not 403, for hidden drafts, so draft IDs cannot be probed.
- Validation produces a separate candidate and the store is touched only after it succeeds.

### Test gaps

The Vitest suite covers entry validation, preview visibility and query contracts well. It has no tests for registration, password reset, token-scope mapping on admin routes, media upload, content-type mutation, or webhook delivery — which is where findings 1-8 live.

## Source excerpt

From [tests/cms-boundaries.test.ts](../tests/cms-boundaries.test.ts) (lines 88-103).

```ts
  it("preserves defaults, explicit null, false, zero, JSON strings and detached values", async () => {
    const schema = { ...article, fields: [
      { id: "f", name: "flag", displayName: "Flag", type: "boolean" as const, defaultValue: true },
      { id: "n", name: "number", displayName: "Number", type: "number" as const, required: true },
      { id: "j", name: "json", displayName: "JSON", type: "json" as const },
    ] };
    expect(validateEntryValues(schema, { number: "0", flag: "false", json: '"string"' })).toEqual({ errors: [], values: { number: 0, flag: false, json: "string" } });
    expect(validateEntryValues(schema, { number: 0 }).values.flag).toBe(true);
    expect(validateEntryValues(schema, { number: 0, flag: null }).values.flag).toBeNull();
    expect(validateEntryValues(schema, { number: null }).errors).not.toHaveLength(0);
    const input = structuredClone(values);
    const result = await createEntry(article.uid, input, "Test");
    expect(result).toHaveProperty("data");
    input.seo.nested.push(2);
    expect(result.data?.values.seo).toEqual({ nested: [1] });
  });
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
