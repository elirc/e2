# `src/lib/cms/query.ts`

## What This File Is For
This file handles list-query behavior for content entries. It is a query helper module.

## Why This File Matters
This file teaches how the app translates HTTP query parameters into data filtering, sorting, pagination, projection, and limited relation population. That is a common source of subtle bugs in real applications.

## Key Exports / Main Units
- `listResult`
  Builds the shared paginated list response shape.
- `applyEntryQuery`
  Main query pipeline for content list endpoints.
- `coerceFieldValue`
  Converts some user-provided values into field-type-aware representations.

## How It Works
`applyEntryQuery` (`query.ts:49-118`) runs this pipeline:
1. Normalize query input into `URLSearchParams` (`toMap`, `10-25`).
2. Read `locale`, `publicationState`, `page`, `pageSize`, `sort`, `fields` and `populate`. Non-integer or non-positive page values fall back to 1 and 20. `page` is capped at 10000 and `pageSize` at 100 (`57-60`).
3. Keep only this content type's entries (`69`).
4. Apply locale filtering (`71-73`), then publication state (`75-79`). `preview` keeps every non-deleted status, including drafts and archived entries. Anything else keeps only `published`.
5. Apply `filters[field]=value` (`81-93`). Query strings are normalized with `normalizeValue` (`27-32`), so `"true"` becomes a boolean and `"10"` becomes a number. String-to-string comparison is a case-insensitive substring match.
6. Sort (`95-110`). The sort key is looked up in `entry.values` first, then on the entry record, with an `id` tie-break.
7. Count `total` **after** filtering and **before** slicing (`112-114`), so `meta.total` describes what the caller is allowed to see.
8. Project (`selectFields`, `120-144`). Each attribute map is `structuredClone`d (`142`). With `populate=*`, relation and media values are wrapped as `{ ref, type, target }` (`146-170`).

Whether a caller may use `preview` is decided by the route, not here: `src/app/api/[uid]/route.ts:13-19` deletes the parameter for callers without read rights.

The important subtlety is that this file does not actually load related records. `populate=*` currently decorates values with reference metadata rather than fetching target objects.

## How It Connects To Other Files
- `store.ts`
  Calls `applyEntryQuery` from `listEntries` (`store.ts:260-267`).
- `entry-validation.ts`
  Imports `coerceFieldValue`.
- `contracts.ts`
  Supplies entry and content-type shapes.
- Public content routes
  Depend on the output structure this file returns.

## Important Design Choices
- Query logic is separate from route logic
  This keeps public API handlers small.
- Filtering is metadata-aware but still generic
  The same logic can work across multiple content types.
- Population is intentionally shallow
  That keeps the learning scaffold simpler, but also means "populate" is not full relation hydration.

## Things A Junior Dev Should Notice
- Default behavior shows only `published`. `preview` shows drafts and archived entries too, but never deleted ones.
- `populate=*` does not load related entries. It only labels the stored IDs.
- String filtering uses case-insensitive substring matching, not exact matching.
- Sorting can use either entry metadata fields or values inside `entry.values`.
- `coerceFieldValue` (`172-188`) lives here but is used on the **write** path by `entry-validation.ts:31`. It handles `number`, `boolean` and `json`; every other type passes through unchanged. A JSON string that fails to parse throws, and the validator turns that into a field error.
- Filters can name any key, including keys that are not fields of the content type. `filters[secret]=x` simply matches nothing; it is not rejected.

## Code Review Lens
Focus on:
- correctness of filter semantics
- consistency between documented API behavior and actual query behavior
- whether pagination and sorting remain deterministic enough for clients

Watch for:
- filters that work for strings but not booleans or numbers
- route parameters being passed through without validation
- `populate` or `fields` options exposing more than intended
