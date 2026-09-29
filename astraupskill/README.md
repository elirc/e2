# Northstar CMS: publication and validation boundaries

This course follows a real CMS request from a Next.js handler into a process-local content store. The improvement has two connected purposes: public readers must not obtain drafts by choosing a query parameter, and rejected writes must leave entries, revisions and audit history unchanged. You will study working code rather than treating the presence of a Prisma schema as evidence of database persistence. The running services still use JavaScript collections on globalThis.

Start with JavaScript objects, promises, HTTP status codes and TypeScript unions. You should be comfortable reading an object spread and explaining the difference between a missing property and one explicitly set to null. You do not need prior knowledge of content management systems. A content type defines fields; an entry supplies values; a revision captures a previous accepted state; an actor is the user or API token associated with a request. See contracts.ts, store.ts and cms-api.ts for these definitions.

Install from the project root with `npm ci`, then use `npm test`, `npm exec tsc -- --noEmit`, `npm run lint` and `npm run build`. Run `npm run dev` for the local learning UI. Use the local login endpoint for a fresh session; the seeded session can expire. The CLI and browser assume the same single process, and restarting that process resets mutations to seeded data.

Read chapters 01 through 04 before changing anything. Work through the three exercises in chapter 05, compare your results with chapter 06, and then trace a request without running it using chapter 07. VERIFICATION separates observed checks from untested deployment properties. The API tests stub fetch, so they cannot accidentally call configured webhook destinations. Demo credentials, reset previews and simulated administration remain learning scaffolding; this change is not a production authentication redesign.


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
