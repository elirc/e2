# Tests that observe routes and state

`tests/cms-boundaries.test.ts` holds all 34 Vitest tests (several are `it.each` tables) in three `describe` blocks: HTTP publication and identity (`:26-74`), validation before mutation (`:76-130`), and list query contracts (`:131-152`). It needs `npm ci`: it imports `vitest`, `next/server`, and `@/` aliases resolved by `vitest.config.ts`. The pure-module checks in [05-PRACTICE](05-PRACTICE.md) are the no-install complement.

The regression file imports the actual GET, POST and PUT handlers. NextRequest constructs real request objects, and route parameters are promises, as required by this version of Next. Assertions check status codes, nonempty successful results, filtered totals and exact saved values. A test that only called every on an empty array would pass without proving public data remained accessible; the suite requires a real published result.

The suite restores a deep-cloned store baseline before every test (`:20-24`, `Object.assign(store, structuredClone(baseline))`). Because `getStoreSnapshot()` returns the live object, this resets the real module state rather than a copy. It replaces global fetch with a deterministic response and restores globals afterwards. This prevents webhook execution from depending on the network and makes rejected-write assertions stronger: invalid input must cause no fetch call at all. The fixture uses a freshly authenticated local session rather than relying on the seeded session's expiration date.

Failure-state tests compare complete independent snapshots, including entries, revisions and audits. Query tests (`:137-143`) use numeric versions 2 and 10, plus equal values with different IDs, to distinguish numeric ordering from lexical ordering and expose unstable ties. Detached-result tests mutate an SEO array in a returned DTO and assert the stored array is unchanged.

To run one test, pass its name: `npm test -- -t "denies a write-only token"`. Run the full test command before the build. If the preview test fails, inspect which actor branch was resolved; check cookie name, expiration, token scope and permission before changing visibility logic. If a state snapshot differs after rejected input, find the first write preceding validation. If TypeScript rejects a test helper, repair the fixture to match real interfaces rather than widening production input types to silence it.

These checks prove process-local behavior and handler contracts. They do not demonstrate durable transactions, multi-worker shared state, reliable webhook delivery or browser end-to-end flows. A passing production build demonstrates compilation and route generation, not deployment safety. Keep those distinctions when extending the course to a real repository layer.

## Source excerpt

From [tests/cms-boundaries.test.ts](../tests/cms-boundaries.test.ts) (lines 62-74).

```ts
  it("exercises authorized create, partial update and rejected write through actual routes", async () => {
    const bearer = token(["write"]);
    const write = (method: string, body: unknown) => new NextRequest("http://localhost/api/article", { method, headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" }, body: JSON.stringify(body) });
    const created = await POST(write("POST", { values }), context);
    expect(created.status).toBe(201);
    const id = (await created.json()).data.id;
    expect((await PUT(write("PUT", { values: { title: "Updated" } }), detail(id))).status).toBe(200);
    expect(store.entries.find((x) => x.id === id)?.values.body).toBe("Body");
    const before = structuredClone(store);
    expect((await PUT(write("PUT", { values: { title: 123 } }), detail(id))).status).toBe(400);
    expect(store).toEqual(before);
  });
});
```


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
