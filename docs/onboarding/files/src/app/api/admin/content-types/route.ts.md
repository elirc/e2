# `src/app/api/admin/content-types/route.ts`

## What This File Is For
This file implements the collection-level admin API for content types. It is an API entry point for schema management.

## Why This File Matters
The CMS is fundamentally about user-defined content models, so this route is architecturally important. It also shows the standard "authorize, validate, delegate" pattern in a core admin workflow.

## Key Exports / Main Units
- `GET`
  Returns all registered content types.
- `POST`
  Creates a new content type definition.

## How It Works
For both methods, the route first calls `requirePermission` (`route.ts:7`, `16`). Remember that a `write`-scope API token satisfies `contentTypes:create`, because token checks only look at the verb (`src/lib/server/cms-api.ts:86-97`).

`GET`:
- requires `contentTypes:read`
- returns `listContentTypes()`

`POST`:
- requires `contentTypes:create`
- parses JSON
- checks for `uid`, `apiId`, `displayName`, and `fields`
- delegates to `createContentType`
- returns `201`

The route trusts the domain layer for deeper meaning, but it still performs basic shape validation at the HTTP boundary.

## How It Connects To Other Files
- `cms-api.ts`
  Handles permission enforcement and JSON helpers.
- `store.ts`
  Owns actual read and create logic for content types.
- `contracts.ts`
  Defines the shape the route is trying to create.
- Public content routes and admin UI
  Eventually depend on these content types existing and being well-formed.

## Important Design Choices
- Permission checks are explicit per method
  This makes route behavior readable.
- Only basic request-shape validation happens here
  Richer invariants are expected to live in the domain layer.
- The route returns the newly created content type directly
  That is a practical admin API pattern.

## Things A Junior Dev Should Notice
- `fields` only has to be an array (`route.ts:22`). Nothing downstream validates it either: `createContentType` (`store.ts:148-169`) spreads the input straight into the record. Field names, types and `pattern` strings are first exercised when an entry is validated. A bad regex `pattern` makes every value for that field fail (`entry-validation.ts:46-48`).
- `createContentType` does not check that `uid` or `apiId` is unique. It `unshift`s the new type, and `getContentType` returns the first match (`store.ts:104-107`). A second type with an existing `uid` therefore shadows the original, and the old entries are validated against the new definition from then on.
- The sibling `src/app/api/admin/content-types/[uid]/route.ts` passes the raw PATCH body to `updateContentType`, which `Object.assign`s it (`store.ts:178`). That includes `uid` and `id`.
- Creating a content type changes how future content requests and UI forms behave. This is not "just another admin resource."
- A bad content-type definition can create cross-cutting bugs because so much behavior is metadata-driven.

## Code Review Lens
Focus on:
- whether the permission is right for each method
- whether request validation is strong enough for a schema-defining endpoint
- whether content-type creation should enforce additional invariants like field-name uniqueness or reserved names

Watch for:
- adding new field metadata without updating domain validation
- accepting malformed field definitions that the UI or query layer cannot handle
- routes becoming responsible for business validation that should be shared elsewhere
