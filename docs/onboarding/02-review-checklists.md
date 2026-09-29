# Review Checklists

This checklist is tailored to the patterns in this repo, but it should still be useful in similar full-stack TypeScript apps with route handlers, domain services, and metadata-driven UI.

## Business logic / services
What to look for:
- Does the change preserve core invariants around entries, content types, permissions, revisions, audit logs, and webhooks?
- Is logic being added in the right layer, or is route/UI code starting to absorb domain rules?
- Are reads and writes still shaped consistently?

Common failure modes:
- Updating entry data without creating a revision.
- Changing lifecycle state without updating timestamps.
- Adding a new field type without teaching validation and rendering layers how to handle it.
- Scattering domain rules across route handlers instead of centralizing them.

Good questions to ask:
- What must always happen when this operation succeeds?
- What secondary records or side effects should accompany this write?
- If this logic moves later to a real database, does the current shape still make sense?

Subtle bugs a junior dev might miss:
- Replacing rather than merging entry values.
- Forgetting locale-specific behavior.
- Returning success even though the content type lookup failed earlier in the flow.

## API routes / controllers
What to look for:
- Does the route authorize before mutating?
- Does it validate request shape before calling the domain layer?
- Is the route thin, or is it quietly becoming a second business-logic layer?

Common failure modes:
- Missing auth checks on one method but not another.
- Inconsistent status codes between similar routes.
- Leaking internal error shape directly to clients.

Good questions to ask:
- What actor types can reach this route?
- Should this route behave differently for session users versus API tokens?
- Is there any branch that skips validation or permission checks?

Subtle bugs a junior dev might miss:
- A route allows `GET` publicly but accidentally exposes draft content.
- A token with `write` scope can do more than intended because action mapping is too broad.
- A route trusts `body.role` or `body.uid` more than it should.

## Database schema and persistence logic
What to look for:
- Does the persistence model preserve the domain concepts cleanly?
- Are uniqueness, relations, and lifecycle timestamps modeled where they need to be?
- If a field is metadata-driven in memory, can the database represent it without ambiguity?

Common failure modes:
- Losing revision history fidelity when mapping to a database.
- Modeling content entry values in a way that makes validation or querying brittle.
- Forgetting indexes / uniqueness around API IDs, emails, or role-permission joins.

Good questions to ask:
- What invariants must the database enforce instead of just the application?
- Which write operations should become transactional later?
- Will this schema support both admin UI needs and API query needs?

Subtle bugs a junior dev might miss:
- Renaming a model or field without updating all relations.
- Creating a schema that can store data but not reconstruct lifecycle or audit meaning.
- Using nullable fields where "missing" and "intentionally unset" mean different things.

## Frontend state and UI behavior
What to look for:
- Is the UI rendering based on stable domain data, or on ad hoc assumptions?
- Does the component reflect content-type metadata correctly?
- Are states like missing data, draft status, and revision history rendered safely?

Common failure modes:
- UI silently breaks when a new field type appears.
- A page assumes a field like `title` exists for every content type.
- Components overfit to seeded data rather than the contract.

Good questions to ask:
- If the content type changes, will this UI still behave correctly?
- Is this component really generic, or only generic for current examples?
- Are we showing placeholder actions that might mislead users into thinking behavior is wired?

Subtle bugs a junior dev might miss:
- JSON fields rendered as `[object Object]`.
- Boolean fields treated like strings.
- Revision or status labels displaying stale data because the page read and the write path drifted apart.

## Async code / concurrency / race conditions
What to look for:
- Does the code assume writes happen one at a time?
- Are side effects ordered intentionally?
- Could one failure leave state half-updated?

Common failure modes:
- Entry created but webhook enqueue skipped.
- Entry updated and audit logged, but revision creation omitted if an exception is thrown later.
- In-memory assumptions hiding race conditions that a database-backed version will expose.

Good questions to ask:
- If two requests hit the same entry at once, what happens to `version`?
- Which operations should eventually share a transaction boundary?
- What should happen if a webhook delivery fails after the core write succeeds?

Subtle bugs a junior dev might miss:
- "Last write wins" happening accidentally instead of by design.
- Incrementing version after recording a revision and producing inconsistent history.
- Retrying side effects in a way that duplicates business actions.

## Auth / permissions / security-sensitive paths
What to look for:
- Is actor resolution correct and explicit?
- Are cookie sessions and API tokens handled differently when needed?
- Are secrets stored / returned safely?

Common failure modes:
- Returning too much user or token detail in auth responses.
- Treating any bearer token as equivalent to a user session.
- Adding a new route without matching permission enforcement.

Good questions to ask:
- Which permission is actually required here, and why?
- Could a service token perform an admin-only action by mistake?
- Are we exposing plaintext secrets after creation when we should only show them once?

Subtle bugs a junior dev might miss:
- Comparing unhashed tokens to stored hashes incorrectly.
- Forgetting expiry checks.
- Assuming "authenticated" implies "authorized."

## Realtime or event-driven code
Observed from code:
- There is no realtime transport yet.
- There is event-driven behavior via webhook triggering and delivery retries.

What to look for:
- Are events emitted for the right lifecycle transitions?
- Are failure states visible and recoverable?
- Is event payload shape stable enough for consumers?

Common failure modes:
- Emitting a webhook on create but not update.
- Changing payload shape without updating consumers.
- Forgetting to record delivery attempts and next retry time.

Good questions to ask:
- Which state changes deserve an event?
- Is failure isolated from the primary write?
- What does a downstream system need to identify the entity safely?

Subtle bugs a junior dev might miss:
- Triggering on draft save when only publish should notify.
- Retrying forever with no terminal visibility.
- Sending inconsistent locale or status data in the payload.

## Error handling and observability
What to look for:
- Does the code return meaningful HTTP errors?
- Are invalid states visible to developers through audit records, delivery records, or explicit messages?
- Does the failure path preserve enough context to debug?

Common failure modes:
- Catching errors and returning vague success-ish responses.
- Not distinguishing bad input from missing records.
- Missing audit events for sensitive actions.

Good questions to ask:
- If this fails in production, how would we know why?
- What information should be preserved for operators but not exposed to clients?
- Does the error path keep the system state coherent?

Subtle bugs a junior dev might miss:
- Swallowing JSON parse or form-data errors and continuing.
- Returning 200 with `{ error: ... }`.
- Forgetting to update timestamps or metadata when failure branches still mutate state.

## Types, contracts, and validation
What to look for:
- Are types capturing real invariants or just making TypeScript happy?
- Are runtime validation and TypeScript types aligned?
- If a new field type or action is added, were all relevant unions updated?

Common failure modes:
- Type definitions updated, but query/render/validation logic not updated.
- Overly broad `Record<string, unknown>` use hiding assumptions.
- Route-level validation that is weaker than the domain contract.

Good questions to ask:
- What invalid input can still reach this code?
- Which types are source-of-truth types versus convenience types?
- Is this union exhaustive enough to fail loudly when new cases appear?

Subtle bugs a junior dev might miss:
- A new permission string compiles but is never granted anywhere.
- A field is marked optional in TypeScript but required in runtime logic.
- A union branch becomes unreachable but still looks supported.

## Tests and missing test coverage
Observed from code:
- There is not a meaningful automated test suite yet.

What to look for:
- Whether changes affect business rules that should be test-first candidates.
- Whether route behavior depends on combinations of actor type, permission, and lifecycle state.

Common failure modes:
- Only testing happy paths.
- Not testing permission failures.
- Not testing side effects such as revisions or webhook records.

Good questions to ask:
- What is the smallest high-value test for this change?
- Which edge case would be most embarrassing to break here?
- Does this behavior depend on seeded data in a way a test should make explicit?

Subtle bugs a junior dev might miss:
- Publish works, but unpublish or archive does not.
- Reset-token flow works for valid tokens but not expired or missing ones.
- Entry filtering works for strings but fails for booleans or JSON fields.
