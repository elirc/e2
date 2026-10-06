# Verification and repeatable commands

The final delivery records terminal results for the actual test suite, TypeScript check, lint and Next production build. This chapter is updated from the saved command records only after they complete successfully. The initial resumed test run caught an expired seeded-session fixture; the corrected fixture obtains a fresh local session. Earlier four-check summaries counted commands, not four independently sufficient correctness cases, and are superseded by the expanded suite.

Repeat from the canonical project root using the checked-in package lock: npm ci, npm test, npm exec tsc -- --noEmit, npm run lint, and npm run build. Node 22 was used for the local checks. No original database was initialized or reset. The current store is process memory, even though prisma/schema.prisma describes an intended future data model. Do not interpret a successful build as a migration or a durable storage test.

The tests import actual route handlers, construct NextRequest objects, await promised parameters and compare actual JSON responses. They also call the real services for malformed-value and lifecycle matrices. Fetch is replaced during tests, so webhook destinations are never contacted. Numeric ordering, stable ID ties and detached nested projections are exercised directly. Tests restore the baseline between scenarios so one invalid or successful write cannot contaminate another case.

Limits remain explicit. Authentication scaffolding includes demo accounts and reset previews and is suitable for local learning. x-demo-role is disabled unless explicitly enabled outside production; this does not redesign every administration endpoint. Store getters used by trusted server modules still expose mutable objects. Webhook signing still uses the existing header convention and delivery state is not durable; no HMAC or exactly-once claim is made. No deployment, live provider or browser end-to-end run is included in these regression results.

The original snapshots in `snapshots/` identify what changed. The report records failures as well as the passing final checks. Future edits should rerun the relevant contract tests and refresh the evidence rather than retaining this completion claim unchanged.


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)

## Final recorded checks, September 19, 2026

**34 tests passed.** All commands below completed with exit code zero.

| Command | Result | Evidence |
| --- | --- | --- |
| `npm.cmd test` | Passed | [Record](evidence/resume14-tests-02.json) |
| `npm.cmd exec tsc -- --noEmit` | Passed | [Record](evidence/resume14-types-01.json) |
| `npm.cmd run lint` | Passed | [Record](evidence/resume14-lint-01.json) |
| `npm.cmd run build` | Passed | [Record](evidence/resume14-build-01.json) |

Each JSON record names a `.log` file, but the log files were never committed to this repository; only the four JSON records are. The `cwd` field in the records is the machine path where the commands originally ran, not a path in this repo.

The Next build emitted a file-tracing warning related to the existing filesystem-enabled store; compilation and route generation completed successfully.

**Status note (2026-10-06).** The table above is the September record and was not re-run: every one of those commands needs `npm ci` (Vitest, Next, TypeScript, ESLint). On a fresh clone without dependencies, the six Part A practice checks in [05-PRACTICE](05-PRACTICE.md) were run with `node --experimental-strip-types --test` and all six passed. The 34-test count was re-derived by counting the `it`/`it.each` cases in `tests/cms-boundaries.test.ts`.
