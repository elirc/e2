# What This File Is For
This file renders the admin page for viewing one content entry and its revision history. It is a page-level UI entry point.

# Why This File Matters
This file shows how the admin UI consumes the same domain model that powers the API. It also teaches a useful frontend pattern: page components should compose domain reads and delegate detailed rendering to child components.

# Key Exports / Main Units
- `default async function ContentEntryPage`
  The page component for `/admin/content/[uid]/[entryId]`.

# How It Works
The page does three main reads:
- `getContentType(uid)`
- `getEntry(uid, entryId)`
- `listRevisions(entry.id)`

Then it branches:
- if either the content type or entry is missing, it renders an error state inside `AdminShell`
- otherwise it renders the editor preview plus a revision-history panel

The page itself does not render field-by-field UI. It hands that off to `EntryFormPreview`.

# How It Connects To Other Files
- `src/lib/cms/store.ts`
  Provides the content type, entry, and revision data.
- `src/components/content/entry-form-preview.tsx`
  Renders the dynamic field view based on the content-type definition.
- `src/components/admin/admin-shell.tsx`
  Provides the shared admin layout.

# Important Design Choices
- Resolve data at the page level
  This keeps child components simpler.
- Delegate schema-driven rendering to a dedicated component
  That keeps the page focused on composition, not field-type logic.
- Render revision history on the same screen
  This reflects the product’s workflow emphasis.

# Things A Junior Dev Should Notice
- The page does not fetch through the API layer; it reads directly from the store because this is a server-rendered app with colocated domain logic.
- The page assumes revision history is meaningful for the entry and renders it alongside the editor.
- The page currently presents data and workflow context, not a fully wired editing submission flow.

# Code Review Lens
Focus on:
- whether page-level data fetching stays coherent and minimal
- whether missing-state handling is clear
- whether the page stays responsible for composition rather than domain logic

Watch for:
- adding field-type rendering logic directly into the page
- making the page depend on seeded-field names instead of the content-type definition
- forgetting to update the page when revision or workflow concepts change

# Common Change Scenarios
- Add a "restore revision" action
  Inspect the revision list UI, route handlers, and `restoreRevision` in `store.ts`.
- Add richer editor metadata
  Inspect the child component and workflow side panel.
- Move data reads behind API calls
  Inspect server/component boundaries and loading/error behavior.

# Suggested Exercises
- Trace how the page finds the correct content type and entry from URL params.
- List what the page knows about the entry versus what `EntryFormPreview` knows.
- Identify one thing this page intentionally does not do.
- Propose how you would add optimistic UI after a publish action.

# Observed Facts vs Inference
Observed facts:
- The page reads content type, entry, and revisions from the store.
- It renders an error state or the editor preview plus revision history.

Inference / likely intent:
- The file is meant to model a clean server-rendered admin page that composes domain reads without burying business logic inside UI code.
