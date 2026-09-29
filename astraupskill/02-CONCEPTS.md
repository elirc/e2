# Permission, presence and candidate validation

A query parameter is a requested representation, not proof of authority. A caller can ask for preview, but the handler decides whether that caller may read drafts. For users this means entries:read; for API tokens it means read or manage scope. The same principle applies to identifiers: knowing a draft ID does not grant access to the draft. A useful test compares collection reads with single-item reads so one route cannot bypass the other.

Validation must happen before mutation. Constructing a candidate first allows a rejected number, locale or field name to return an error without increasing the entry version or adding a revision. Testing only the error message is weaker than comparing an independent snapshot of the entire store. A snapshot must clone nested objects; holding another reference to the original store would conceal a mutation.

Presence has its own meaning. An omitted field may receive its configured default during creation. Explicit null requests a clear and must not silently turn into the default. False and zero are real values rather than missing values. Partial updates merge the existing accepted values with the provided patch before validating the candidate, so omission preserves existing content. Arrays and strings are not accepted as values maps.

Coercion should be small and deliberate. Numeric strings can become finite numbers, and the strings true and false can become booleans. Arrays, objects and whitespace do not become zero. Invalid JSON text is rejected; a quoted JSON string is valid JSON and remains a string after parsing. The recursive JSON check rejects nonfinite numbers and cyclic objects for direct service callers.

Finally, a public DTO should be detached from storage. Copying only the outer attributes object is insufficient when SEO data contains nested arrays. structuredClone in the projection prevents a caller mutating a nested result from changing the accepted entry. This is object ownership, not a database transaction or a cross-process concurrency mechanism.

## Source excerpt

From [src/lib/cms/query.ts](../src/lib/cms/query.ts). The surrounding imports and setup are in the linked file.

```ts
export const coerceFieldValue = (value: unknown, type: FieldType): unknown => {
  if (value === null || value === undefined) return null;
  switch (type) {
    case "number": {
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
      throw new Error("Expected a finite number.");
    }
    case "boolean":
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      throw new Error("Expected true or false.");
    case "json":
      return typeof value === "string" ? JSON.parse(value) : value;
    default: return value;
  }
};
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
