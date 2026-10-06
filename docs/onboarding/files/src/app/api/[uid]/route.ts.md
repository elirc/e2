# `src/app/api/[uid]/route.ts`

## What This File Is For
This file handles collection-level public/content API requests for a dynamic content type. It is a dynamic API entry point.

## Why This File Matters
This is one of the clearest demonstrations of the product goal: once a content type exists, the app can expose content APIs without hand-writing a route per model. It teaches how metadata-driven routing works.

## Key Exports / Main Units
- `GET`
  Lists entries for the content type identified by `uid`.
- `POST`
  Creates a new entry for that content type.

## How It Works
`GET` (`route.ts:7-22`):
- awaits `context.params` for `uid`. Route params are a Promise in this Next version.
- copies the search params (`12`). If the caller asked for `publicationState=preview`, it resolves the actor (`14`). Preview is allowed for a token with `read` or `manage` scope, or for a user whose role has `entries:read` (`15-17`). Otherwise the parameter is **deleted** (`18`), so the caller silently gets the public view instead of a 403.
- calls `listEntries` (`20`). An unknown `uid` gives 404.

`POST` (`24-46`):
- `requirePermission(request, "entries:create")` runs before the body is read (`28-31`).
- parses JSON and requires `body.values` to be truthy (`34-37`). Shape validation happens later in `entry-validation.ts`.
- converts the actor to a display name (`39`) and calls `createEntry(uid, body.values, actorName, body.locale)` (`40`).
- returns 400 with the joined validation errors, or 201 with the new draft (`41-45`).

The route has no field-specific code. The content type is metadata owned by the store.

## How It Connects To Other Files
- `store.ts`
  Provides `listEntries` and `createEntry`.
- `query.ts`
  Is used indirectly for list behavior.
- `cms-api.ts`
  Supplies permission enforcement and response helpers.
- `contracts.ts`
  Defines the entry/content-type vocabulary the route relies on.

## Important Design Choices
- Use one dynamic route for all content models
  This keeps the API surface scalable as new content types are added.
- Keep field knowledge out of the route
  The domain layer owns validation and coercion.
- Allow token or user actors to create entries
  This reflects the machine-to-machine use case described by the product goals.

## Things A Junior Dev Should Notice
- `GET` is public by design; it does not call `requirePermission`. Only the preview branch looks at identity.
- An unknown `uid` returns 404 from `GET`. From `POST` it returns 400 ("Unknown content type."), because `createEntry` reports it as a validation error.
- The route trusts `store.ts` to decide whether the `uid` is valid and how to validate `values`.
- The actor name becomes part of entry metadata, so the route converts the actor into a display string before delegating.

## Code Review Lens
Focus on:
- whether public read behavior is exposing the right states
- whether write auth is enforced before parsing and mutation
- whether `uid` resolution is stable and unambiguous

Watch for:
- draft or deleted content leaking through the list path
- adding route-specific field logic that should live in the domain layer
- accepting bad payloads because body-shape checks are too weak
