# Solutions and review criteria

For exercise 1, extend only the fixture's fields array. A rating of zero must survive because the validator tests presence and type, not truthiness. Five is accepted at the upper boundary; negative one and six are rejected by min and max. The string zero normalizes to number zero. Whitespace, booleans and Infinity fail coercion. Assert against values.rating after successful normalization and require a nonempty errors list for each rejected candidate. Then call createEntry using a controlled type registered in the test store and compare the store snapshot for one invalid case.

For exercise 2, use the API-token factory already present in cms-boundaries.test.ts. The helper calls the real issueApiToken service and returns the plaintext token only to the test. Send it in an Authorization bearer header. The read permission branch explicitly accepts manage and read scope. A write-only token fails that branch even though it can submit edits. Both list and item routes must hide deleted entries. Do not add a production shortcut that treats any token as a reader simply to make the test pass.

For exercise 3, use the existing publication regression as a service-level reference and the create/update route test as the HTTP reference. Construct a NextRequest with method PUT and action=publish in its URL. Take the snapshot after adding the new schema field, so the assertion isolates publication's effect rather than expecting the intentional schema change to disappear. A successful correction uses updateEntry before publication, preserving the original ID and incrementing revisions only for accepted operations.

Review a solution by tracing validation and mutation order. The test must reach the intended failure, not stop earlier because the token is invalid or the body is malformed. Error assertions should be accompanied by state assertions. Parameterized primitive tests and real route tests complement each other: one isolates conversion semantics, while the other verifies that the application actually uses the boundary. Treat extra authentication, uniqueness or persistence features as separate exercises with their own contracts.

## Source excerpt

From [tests/cms-boundaries.test.ts](../tests/cms-boundaries.test.ts). The surrounding imports and setup are in the linked file.

```ts
  it("preserves defaults, explicit null, false, zero, JSON strings and detached values", async () => {
    const schema = { ...article, fields: [
      { id: "f", name: "flag", displayName: "Flag", type: "boolean" as const, defaultValue: true },
      { id: "n", name: "number", displayName: "Number", type: "number" as const, required: true },
      { id: "j", name: "json", displayName: "JSON", type: "json" as const },
    ] };
    expect(validateEntryValues(schema, { number: "0", flag: "false", json: '"string"' })).toEqual({ errors: [], values: { number: 0, flag: false, json: "string" } });
    expect(validateEntryValues(schema, { number: 0 }).values.flag).toBe(true);
    expect(validateEntryValues(schema, { number: 0, flag: null }).values.flag).toBeNull();
    expect(validateEntryValues(schema, { number: null }).errors).not.toHaveLength(0);
    const input = structuredClone(values);
    const result = await createEntry(article.uid, input, "Test");
    expect(result).toHaveProperty("data");
    input.seo.nested.push(2);
    expect(result.data?.values.seo).toEqual({ nested: [1] });
  });
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
