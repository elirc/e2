# Three focused exercises

Exercise 1: add an optional rating field to a cloned content-type fixture, using number type with min zero and max five. Write table-driven tests for 0, 5, negative one, six, a numeric string, whitespace, a boolean and Infinity. Predict which inputs normalize and which are rejected before running the tests. Check errors and the normalized candidate together. Do not change the real seeded content type for this exercise. The acceptance condition is that invalid candidates cause no store mutation when passed through createEntry.

Exercise 2: extend the authorization matrix. Create a manage token and a write-only token with issueApiToken. Give both the same draft detail URL and preview collection URL. Expect manage to read the draft and write-only to see the same public projection as an anonymous caller. Then mark the draft deleted in a controlled fixture and show that neither actor can read it. Use a nonempty published control record so hiding all entries cannot accidentally satisfy the exercise.

Exercise 3: add a regression for a missing required field after the content type changes. Create an accepted draft, append a required field to the test store's type, and invoke the actual PUT publish route with a write token. Assert 400 and compare a deep store snapshot taken after the schema change but before publication. Update the draft with the required field, publish successfully, and assert that a second publish does not add a revision or audit. Restore all fixture state afterwards.

For each exercise, write a short explanation of the first rejected boundary, the observable HTTP or service result, and the state that must remain stable. Include the exact command you ran. A screenshot or an error message alone is insufficient evidence. Keep fetch stubbed and work only with cloned or resettable demo state. These exercises extend the existing suite; they do not require a real database, external webhook destination or production credentials. Solutions and review hints are in chapter 06.


## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
