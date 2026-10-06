# `src/app/admin/content/[uid]/[entryId]/page.tsx`

## What This File Is For
This file renders the admin page for viewing one content entry and its revision history. It is a page-level UI entry point.

## Why This File Matters
This file shows how the admin UI consumes the same domain model that powers the API. It also teaches a useful frontend pattern: page components should compose domain reads and delegate detailed rendering to child components.

## Key Exports / Main Units
- `default async function ContentEntryPage`
  The page component for `/admin/content/[uid]/[entryId]`.

## How It Works
The page does three main reads:
- `getContentType(uid)`
- `getEntry(uid, entryId)`
- `listRevisions(entry.id)`

Then it branches:
- if either the content type or entry is missing, it renders an error state inside `AdminShell`
- otherwise it renders the editor preview plus a revision-history panel

The page itself does not render field-by-field UI. It hands that off to `EntryFormPreview`.

## How It Connects To Other Files
- `src/lib/cms/store.ts`
  Provides the content type, entry, and revision data.
- `src/components/content/entry-form-preview.tsx`
  Renders the dynamic field view based on the content-type definition.
- `src/components/admin/admin-shell.tsx`
  Provides the shared admin layout.

## Important Design Choices
- Resolve data at the page level
  This keeps child components simpler.
- Delegate schema-driven rendering to a dedicated component
  That keeps the page focused on composition, not field-type logic.
- Render revision history on the same screen
  This reflects the product’s workflow emphasis.

## Things A Junior Dev Should Notice
- The page does not fetch through the API layer; it reads directly from the store (`page.tsx:11-12`, `24`), because this is a server-rendered app with colocated domain logic.
- Reading the store directly also skips every permission check. Neither this page nor `src/app/admin/layout.tsx` resolves a session, and `getEntry` returns entries in any status. An anonymous visitor to `/admin/content/<uid>/<id>` therefore sees drafts and soft-deleted entries that `GET /api/<uid>/<id>` would hide with a 404. The sibling list page does the same through `getStoreSnapshot()` (`src/app/admin/content/[uid]/page.tsx:14`).
- The page assumes revision history is meaningful for the entry and renders it alongside the editor.
- The page currently presents data and workflow context, not a fully wired editing submission flow.

## Code Review Lens
Focus on:
- whether page-level data fetching stays coherent and minimal
- whether missing-state handling is clear
- whether the page stays responsible for composition rather than domain logic

Watch for:
- adding field-type rendering logic directly into the page
- making the page depend on seeded-field names instead of the content-type definition
- forgetting to update the page when revision or workflow concepts change
