# What This File Is For
This file implements the collection-level admin API for content types. It is an API entry point for schema management.

# Why This File Matters
The CMS is fundamentally about user-defined content models, so this route is architecturally important. It also shows the standard "authorize, validate, delegate" pattern in a core admin workflow.

# Key Exports / Main Units
- `GET`
  Returns all registered content types.
- `POST`
  Creates a new content type definition.

# How It Works
For both methods, the route first calls `requirePermission`.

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

# How It Connects To Other Files
- `cms-api.ts`
  Handles permission enforcement and JSON helpers.
- `store.ts`
  Owns actual read and create logic for content types.
- `contracts.ts`
  Defines the shape the route is trying to create.
- Public content routes and admin UI
  Eventually depend on these content types existing and being well-formed.

# Important Design Choices
- Permission checks are explicit per method
  This makes route behavior readable.
- Only basic request-shape validation happens here
  Richer invariants are expected to live in the domain layer.
- The route returns the newly created content type directly
  That is a practical admin API pattern.

# Things A Junior Dev Should Notice
- `fields` are accepted as an array but not deeply validated here. That is a deliberate boundary decision, but it also means deeper validation must exist elsewhere.
- Creating a content type changes how future content requests and UI forms behave. This is not "just another admin resource."
- A bad content-type definition can create cross-cutting bugs because so much behavior is metadata-driven.

# Code Review Lens
Focus on:
- whether the permission is right for each method
- whether request validation is strong enough for a schema-defining endpoint
- whether content-type creation should enforce additional invariants like field-name uniqueness or reserved names

Watch for:
- adding new field metadata without updating domain validation
- accepting malformed field definitions that the UI or query layer cannot handle
- routes becoming responsible for business validation that should be shared elsewhere

# Common Change Scenarios
- Add more field-level validation
  Inspect `contracts.ts`, `store.ts`, and dynamic form rendering.
- Add bulk import/export of content models
  Inspect the CLI and any persistence assumptions.
- Add support for components or dynamic zones at create time
  Inspect Prisma schema alignment and UI rendering contracts.

# Suggested Exercises
- Trace how a newly created content type could affect a future `/api/:uid` request.
- Identify which validations should stay here and which should move deeper.
- Propose one invalid content-type payload that this route currently might allow.
- Explain why schema-management routes deserve stricter review than simple CRUD endpoints.

# Observed Facts vs Inference
Observed facts:
- This route lists and creates content types.
- It enforces explicit permissions and basic body-shape checks.

Inference / likely intent:
- The author wants content-type management to look like a first-class admin API, not a hidden internal mechanism.
