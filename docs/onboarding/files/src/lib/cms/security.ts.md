# What This File Is For
This file provides low-level security helpers for password hashing and opaque token handling. It is a helper/adapter module.

# Why This File Matters
It teaches a junior developer an important lesson: security-sensitive behavior should be centralized and small. Even in a learning-oriented repo, password and token logic should not be rewritten ad hoc inside routes or services.

# Key Exports / Main Units
- `hashPassword`
  Hashes a password using PBKDF2 and a random salt.
- `verifyPassword`
  Verifies a plaintext password against the stored `salt:hash` format.
- `hashOpaqueToken`
  Hashes session or API tokens before storage/comparison.
- `createPlainToken`
  Generates caller-facing opaque tokens with a prefix.
- `lastFour`
  Returns a display-safe token suffix for UI and logging.

# How It Works
Passwords:
- A random salt is generated unless one is passed in.
- PBKDF2 derives a key.
- The stored format is `salt:hexDigest`.

Opaque tokens:
- The caller receives a random token string such as `cms_<hex>`.
- The system stores only a SHA-256 hash of that token.
- Later comparisons are done by hashing the presented token and matching hashes.

This means the system can identify a token later without storing the raw value.

# How It Connects To Other Files
- `demo-data.ts`
  Uses these helpers to seed safe-ish password and token representations.
- `store.ts`
  Uses `verifyPassword`, `hashPassword`, `createPlainToken`, `hashOpaqueToken`, and `lastFour`.
- `cms-api.ts`
  Depends indirectly on these helpers through token/session resolution in the store.

# Important Design Choices
- Keep password and token logic separate from route handlers
  This reduces copy-paste security bugs.
- Use opaque random tokens rather than structured JWT logic
  This keeps the learning example simple.
- Store token hashes, not plaintext
  This follows a safer pattern for recoverable credentials.

# Things A Junior Dev Should Notice
- `verifyPassword` returns `false` if the stored format is malformed. That protects callers from unsafe assumptions.
- `lastFour` is for display only, not identity or security.
- This file does not handle timing-safe comparison explicitly; in a production auth system, that is something to think about.

# Code Review Lens
Focus on:
- whether security logic stays centralized here
- whether new callers accidentally store plaintext secrets
- whether token or password format changes are rolled out consistently

Watch for:
- comparing raw tokens to hashed tokens
- leaking generated plaintext tokens beyond the one-time creation response
- weakening hashing behavior for convenience

# Common Change Scenarios
- Switch password hashing algorithm
  Inspect seed data, auth flows, and any existing stored format assumptions.
- Add token types
  Inspect where prefixes are used and where scope/expiry rules differ.
- Add password reset hardening
  Inspect `store.ts` reset flow and route handlers.

# Suggested Exercises
- Trace a login attempt from the auth route into this file and back.
- Explain why hashing tokens is useful even when the token is random.
- Identify what would break if the stored password format changed.
- Propose one test case for malformed stored hashes.

# Observed Facts vs Inference
Observed facts:
- Passwords use PBKDF2 with a random salt.
- Session and API tokens are hashed with SHA-256 before storage.

Inference / likely intent:
- The repo favors understandable, standard-library security helpers over adding a heavier auth stack too early.
