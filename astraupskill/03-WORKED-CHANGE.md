# Worked change: validate before publishing state

The original validator selected values with nullish coalescing. That treated an explicit null like an omitted field and could restore a default unexpectedly. Boolean coercion converted every value other than true into false. As a result, malformed values could become apparently valid state. The staged draft also left publication free to resurrect archived or deleted entries and did not revalidate entries after a content-type change.

The new entry-validation module checks the outer shape, rejects unknown field names and uses own-property presence to choose a default. It then validates field-specific types and bounds before producing a separate candidate map. Creating an entry performs locale validation before allocating a record. Updating checks the original lifecycle and validates merged values before replacing the existing map. The audit and revision functions are reached only after validation succeeds.

Publication reuses the current content-type rules. If a new required field was added since an entry was drafted, publication returns an error without changing status, timestamps or revision count. Archived and deleted records cannot be implicitly restored by publish or unpublish. Repeating publication of an already published, valid entry returns the existing record and does not duplicate its history.

Use the excerpt below as part of the actual store module, not as a standalone program: its helpers and module state are defined earlier in that file. Run `npm test -- -t "prevents invalid partial edits"` from the project root to exercise the workflow. The test creates an entry, tries an invalid edit, changes its schema, attempts publication, then verifies a valid publish and a refused archived-state update. It compares whole-store snapshots at the failure points.

A meaningful variation is to alter the default-value selection back to nullish coalescing. The explicit-null assertion should then fail. Restore the implementation before continuing. This mutation demonstrates why the presence test matters rather than merely asserting that a helper returns a particular value.

## Source excerpt

From [src/lib/cms/store.ts](../src/lib/cms/store.ts). The surrounding imports and setup are in the linked file.

```ts
export const publishEntry = async (uid: string, id: string, actor: string) => {
  const entry = getEntry(uid, id);
  if (!entry) {
    return null;
  }

  const contentType = getContentType(uid)!;
  if (entry.status === "deleted" || entry.status === "archived") return { error: "Entry cannot be published from this state." };
  const { errors, values } = validateEntryValues(contentType, entry.values);
  if (errors.length) return { error: errors.join(" ") };
  if (entry.status === "published") return entry;
  entry.values = values;
  entry.status = "published";
  entry.publishedAt = now();
  entry.updatedAt = now();
  entry.updatedBy = actor;
  entry.version += 1;
  pushRevision(entry, actor, "Published entry");
  recordAudit(actor, "entry.publish", "entry", entry.id, {
    contentTypeUid: uid,
    locale: entry.locale,
    version: entry.version,
  });
  await triggerWebhook("entry.published", { entryId: entry.id, contentTypeUid: uid, locale: entry.locale });
  return entry;
};
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
