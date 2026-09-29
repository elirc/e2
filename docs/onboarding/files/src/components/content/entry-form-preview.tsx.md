# What This File Is For
This file renders a schema-driven preview of an entry editor. It is a UI component.

# Why This File Matters
It shows the UI side of the metadata-driven architecture. A junior developer studying this file can see how one content model can produce many different editor experiences without hand-coding each form.

# Key Exports / Main Units
- `EntryFormPreview`
  Renders the main editor panel and a workflow side rail for one entry.
- `renderValue`
  Small helper that converts unknown field values into displayable strings.

# How It Works
The component receives:
- a `ContentTypeDefinition`
- an `EntryRecord`

It loops over `contentType.fields` and decides how to render each field:
- boolean fields render as a simple status-like block
- markdown, rich text, and JSON render inside a `<pre>`
- everything else renders in a read-only input

It also renders a workflow panel showing locale, version, updater, and publish time, plus placeholder action buttons.

# How It Connects To Other Files
- `contracts.ts`
  Defines the data shape the component relies on.
- `src/app/admin/content/[uid]/[entryId]/page.tsx`
  Passes the content type and entry into this component.
- `store.ts`
  Supplies the field metadata and entry values upstream.

# Important Design Choices
- Render from field metadata instead of per-content-type JSX
  This reflects the whole point of a headless CMS admin surface.
- Treat complex fields as formatted text for now
  This keeps the UI simple while still exposing the underlying data.
- Keep action buttons present but not fully wired
  This helps communicate intended workflow without requiring a full client-state layer yet.

# Things A Junior Dev Should Notice
- The component is generic, but only to a point. It still makes assumptions about how certain field types should be displayed.
- `renderValue` turns objects into JSON text. That is a useful fallback, but not always a final UX.
- If a new field type is added, this component may silently render it in the generic input path unless someone updates it intentionally.

# Code Review Lens
Focus on:
- whether field-type rendering matches the contract semantics
- whether generic rendering hides important edge cases
- whether placeholder controls could be mistaken for real behavior

Watch for:
- rendering unsafe or misleading values
- field types being added in the domain layer without UI support here
- assumptions that all field values can be safely stringified

# Common Change Scenarios
- Add support for relation selectors or media previews
  Inspect field metadata, route/data shape, and whether read-only previews are enough.
- Add editing interactions
  Inspect whether this component should stay server-friendly or become a client component.
- Improve JSON or rich-text display
  Inspect how values are stored and whether formatting should be schema-aware.

# Suggested Exercises
- Pick one field in `demoContentTypes` and explain how this component would render it.
- Identify one field type that would deserve a richer renderer than the current fallback.
- Propose a safe refactor that would make field rendering easier to extend.
- Write a test idea for a content type containing boolean, JSON, and relation fields.

# Observed Facts vs Inference
Observed facts:
- The component renders by iterating over content-type field metadata.
- Some field types get special handling; many use a generic fallback.

Inference / likely intent:
- This is a teaching component meant to show the dynamic-form idea before a full editor implementation exists.
