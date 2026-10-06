# `src/app/api/[uid]/[id]/route.ts`

## What This File Is For
This file handles single-entry API requests for a dynamic content type. It is a dynamic API entry point for record-level operations.

## Why This File Matters
This file is worth studying because it shows how one route can represent multiple lifecycle operations on the same entity: read, update, publish, unpublish, archive, and delete. That makes it a good example of controller branching and workflow design.

## Key Exports / Main Units
- `GET`
  Returns one entry.
- `PUT`
  Either updates values or performs a lifecycle action depending on `?action=...`.
- `DELETE`
  Soft-deletes an entry.

## How It Works
`GET` (`[id]/route.ts:14-27`):
- 404 if the entry does not exist or is `deleted`, for every caller (`20`).
- for any other non-`published` status (draft or archived), 404 unless the caller could preview. The rule is the same as the collection route: a `read`/`manage` token, or a user with `entries:read` (`21-25`). A 404 rather than a 403 avoids confirming that a draft ID exists.

`PUT` (`29-87`) branches on `?action=`:
- `publish` requires `entries:publish`. A validation failure from `publishEntry` becomes 400 (`44`); a missing entry becomes 404.
- `unpublish` also requires `entries:publish` (`48-57`). Archived and deleted entries come back as `null` and therefore 404.
- `archive` requires `entries:archive` (`59-68`).
- no action: requires `entries:update`, needs `body.values`, and calls `updateEntry` (`70-86`). The store merges the patch over the existing values and validates the result.

`DELETE` (`89-102`) requires `entries:delete` and soft-deletes.

Lifecycle rules (which states can be published, edited or unpublished) live in `store.ts`. The route only picks the permission and maps `null` to 404 and `{ error }` to 400.

## How It Connects To Other Files
- `store.ts`
  Supplies `getEntry`, `updateEntry`, `publishEntry`, `unpublishEntry`, `archiveEntry`, and `deleteEntry`.
- `cms-api.ts`
  Supplies permission enforcement and response helpers.
- Admin UI pages
  Would eventually call these lifecycle operations when the preview buttons become real actions.

## Important Design Choices
- Use `PUT` with `?action=` for lifecycle transitions
  This is pragmatic, but it mixes resource updates and state-machine actions in one handler.
- Keep state changes in the store
  The route only chooses which domain operation to run.
- Enforce different permissions per action
  That is a strong design instinct.

## Things A Junior Dev Should Notice
- `publish` and `unpublish` both reuse `entries:publish`.
- `archive` has its own permission.
- Transition rules are enforced in the store, but unevenly. Publish and update refuse archived or deleted entries. `deleteEntry` accepts any state, and there is no "unarchive" path.
- An unknown `action` value (for example `?action=pubilsh`) falls through to the ordinary update branch (`70`). It does not get a 400.
- A normal update path expects `body.values`; the action paths do not.

## Code Review Lens
Focus on:
- whether each action is protected by the right permission
- whether action branching remains understandable as more lifecycle transitions are added
- whether state transitions should reject illegal transitions instead of just overwriting status

Watch for:
- update logic being bypassed through an action branch
- version/timestamp inconsistency after new lifecycle changes
- ambiguous client behavior if multiple actions become possible
