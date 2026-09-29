# What This File Is For
This file handles list-query behavior for content entries. It is a query helper module.

# Why This File Matters
This file teaches how the app translates HTTP query parameters into data filtering, sorting, pagination, projection, and limited relation population. That is a common source of subtle bugs in real applications.

# Key Exports / Main Units
- `listResult`
  Builds the shared paginated list response shape.
- `applyEntryQuery`
  Main query pipeline for content list endpoints.
- `coerceFieldValue`
  Converts some user-provided values into field-type-aware representations.

# How It Works
`applyEntryQuery` follows a clear pipeline:
1. Normalize query input into `URLSearchParams`.
2. Read common controls like `locale`, `publicationState`, `page`, `pageSize`, `sort`, `fields`, and `populate`.
3. Filter entries down to one content type.
4. Apply locale and publication-state filtering.
5. Apply field-level filters such as `filters[title]=foo`.
6. Sort.
7. Slice for pagination.
8. Project fields and optionally wrap relation/media fields in lightweight reference objects.

The important subtlety is that this file does not actually load related records. `populate=*` currently decorates values with reference metadata rather than fetching target objects.

# How It Connects To Other Files
- `store.ts`
  Calls `applyEntryQuery` from `listEntries`.
- `contracts.ts`
  Supplies entry and content-type shapes.
- Public content routes
  Depend on the output structure this file returns.

# Important Design Choices
- Query logic is separate from route logic
  This keeps public API handlers small.
- Filtering is metadata-aware but still generic
  The same logic can work across multiple content types.
- Population is intentionally shallow
  That keeps the learning scaffold simpler, but also means "populate" is not full relation hydration.

# Things A Junior Dev Should Notice
- Default behavior hides deleted entries and, unless `publicationState=preview`, also hides drafts.
- String filtering uses case-insensitive substring matching, not exact matching.
- Sorting can use either entry metadata fields or values inside `entry.values`.
- `coerceFieldValue` only handles a few field kinds. Adding a new field type may need changes here and elsewhere.

# Code Review Lens
Focus on:
- correctness of filter semantics
- consistency between documented API behavior and actual query behavior
- whether pagination and sorting remain deterministic enough for clients

Watch for:
- filters that work for strings but not booleans or numbers
- route parameters being passed through without validation
- `populate` or `fields` options exposing more than intended

# Common Change Scenarios
- Add support for a new filter operator
  Inspect query-parameter parsing and list response stability.
- Add new field-type coercion
  Inspect both read filtering here and write validation in `store.ts`.
- Implement true relation hydration
  Inspect store data shape, performance concerns, and response contract expectations.

# Suggested Exercises
- Trace how `publicationState=preview` changes behavior compared to the default.
- Find one place where `populate=*` is only a partial implementation.
- Propose how you would support array-valued relation filters safely.
- Write a test case idea for sorting on a missing field.

# Observed Facts vs Inference
Observed facts:
- This file handles content listing concerns such as filtering, sorting, pagination, field selection, and shallow population metadata.
- It does not fetch related entities for `populate=*`.

Inference / likely intent:
- The author wants a realistic API surface without committing yet to the complexity of a full query engine.
