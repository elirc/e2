# Permission, presence and candidate validation

A query parameter is a requested representation, not proof of authority. A caller can ask for preview, but the handler decides whether that caller may read drafts. For users this means entries:read; for API tokens it means read or manage scope. The same principle applies to identifiers: knowing a draft ID does not grant access to the draft. A useful test compares collection reads with single-item reads so one route cannot bypass the other. In this repo the rule is written twice, identically: `src/app/api/[uid]/route.ts:15-17` and `src/app/api/[uid]/[id]/route.ts:22-24`.

Authority for *writes* is decided by `requirePermission` (`src/lib/server/cms-api.ts:77-105`), and the two actor kinds are judged differently. A user is checked against the full `domain:action` key in the role table (`src/lib/cms/rbac.ts:3-48`). A token is checked only against the action half (`cms-api.ts:87-91`), so a `write` token satisfies `entries:update` and `contentTypes:delete` alike. Keep that asymmetry in mind whenever you add a new permission.

Validation must happen before mutation. `createEntry` (`src/lib/cms/store.ts:269-314`) and `updateEntry` (`:316-346`) both call `validateEntryValues` and return `{ error }` before the first assignment to the store. Constructing a candidate first allows a rejected number, locale or field name to return an error without increasing the entry version or adding a revision. Testing only the error message is weaker than comparing an independent snapshot of the entire store. A snapshot must clone nested objects; holding another reference to the original store would conceal a mutation.

Presence has its own meaning. An omitted field may receive its configured default during creation. Explicit null requests a clear and must not silently turn into the default. False and zero are real values rather than missing values. Partial updates merge the existing accepted values with the provided patch before validating the candidate (`store.ts:330`), so omission preserves existing content. Arrays and strings are not accepted as values maps (`isPlainRecord`, `src/lib/cms/entry-validation.ts:4-6`). The presence check itself is one line (`entry-validation.ts:29`):

```ts
const input = Object.hasOwn(raw, field.name) ? raw[field.name] : field.defaultValue ?? null;
```

Coercion should be small and deliberate (`src/lib/cms/query.ts:172-188`, shown below). Numeric strings can become finite numbers, and the strings true and false can become booleans. Arrays, objects and whitespace do not become zero. Invalid JSON text is rejected; a quoted JSON string is valid JSON and remains a string after parsing. The recursive JSON check (`entry-validation.ts:8-17`) rejects nonfinite numbers and cyclic objects for direct service callers. Note that coercion and validation are not the same step: `date` fields pass through `coerceFieldValue` unchanged and are only checked later with `Date.parse` (`entry-validation.ts:58`).

Finally, a public DTO should be detached from storage. Copying only the outer attributes object is insufficient when SEO data contains nested arrays. `structuredClone` in the projection (`query.ts:142`) prevents a caller mutating a nested result from changing the accepted entry. This is object ownership, not a database transaction or a cross-process concurrency mechanism.

## Source excerpt

From [src/lib/cms/query.ts](../src/lib/cms/query.ts) (lines 172-188).

```ts
export const coerceFieldValue = (value: unknown, type: FieldType): unknown => {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "number": {
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
      throw new Error("Expected a finite number.");
    }
    case "boolean":
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      throw new Error("Expected true or false.");
    case "json":
      return typeof value === "string" ? JSON.parse(value) : value;
    default: return value;
  }
};
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
