# What This File Is For
This file handles single-entry API requests for a dynamic content type. It is a dynamic API entry point for record-level operations.

# Why This File Matters
This file is worth studying because it shows how one route can represent multiple lifecycle operations on the same entity: read, update, publish, unpublish, archive, and delete. That makes it a good example of controller branching and workflow design.

# Key Exports / Main Units
- `GET`
  Returns one entry.
- `PUT`
  Either updates values or performs a lifecycle action depending on `?action=...`.
- `DELETE`
  Soft-deletes an entry.

# How It Works
`GET`:
- resolves `uid` and `id`
- returns the entry or `404`

`PUT`:
- reads the optional `action` query param
- branches into `publish`, `unpublish`, or `archive` paths when requested
- otherwise enforces `entries:update` and performs a normal value update

`DELETE`:
- enforces `entries:delete`
- calls `deleteEntry`

This route is effectively encoding a state machine at the HTTP boundary, but the state transitions themselves happen in `store.ts`.

# How It Connects To Other Files
- `store.ts`
  Supplies `getEntry`, `updateEntry`, `publishEntry`, `unpublishEntry`, `archiveEntry`, and `deleteEntry`.
- `cms-api.ts`
  Supplies permission enforcement and response helpers.
- Admin UI pages
  Would eventually call these lifecycle operations when the preview buttons become real actions.

# Important Design Choices
- Use `PUT` with `?action=` for lifecycle transitions
  This is pragmatic, but it mixes resource updates and state-machine actions in one handler.
- Keep state changes in the store
  The route only chooses which domain operation to run.
- Enforce different permissions per action
  That is a strong design instinct.

# Things A Junior Dev Should Notice
- `publish` and `unpublish` both reuse `entries:publish`.
- `archive` has its own permission.
- The route does not validate whether a state transition is semantically allowed beyond "entry exists"; that logic is fairly permissive today.
- A normal update path expects `body.values`; the action paths do not.

# Code Review Lens
Focus on:
- whether each action is protected by the right permission
- whether action branching remains understandable as more lifecycle transitions are added
- whether state transitions should reject illegal transitions instead of just overwriting status

Watch for:
- update logic being bypassed through an action branch
- version/timestamp inconsistency after new lifecycle changes
- ambiguous client behavior if multiple actions become possible

# Common Change Scenarios
- Add a `restore` action
  Inspect revision logic, permission naming, and UI workflow expectations.
- Enforce stricter lifecycle rules
  Inspect current status checks in `store.ts` and query visibility behavior.
- Split action routes into separate endpoints
  Inspect frontend call sites and API contract stability.

# Suggested Exercises
- Trace `PUT /api/article/:id?action=publish` into `store.ts` and list every resulting mutation.
- Identify one illegal lifecycle transition this route currently seems to allow.
- Compare the normal update path with the publish path and note what they share and what they do not.
- Propose a test matrix for action-based updates.

# Observed Facts vs Inference
Observed facts:
- This route handles single-entry reads, updates, lifecycle actions, and deletes.
- Lifecycle actions are selected through the `action` query parameter.

Inference / likely intent:
- The route is optimized for a small, teachable API surface rather than a perfectly REST-pure design.
