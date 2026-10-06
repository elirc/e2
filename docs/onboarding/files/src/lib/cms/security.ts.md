# `src/lib/cms/security.ts`

## What This File Is For
This file provides low-level security helpers for password hashing and opaque token handling. It is a helper/adapter module.

## Why This File Matters
It teaches a junior developer an important lesson: security-sensitive behavior should be centralized and small. Even in a learning-oriented repo, password and token logic should not be rewritten ad hoc inside routes or services.

## Key Exports / Main Units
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

## How It Works
Passwords (`security.ts:7-20`):
- A random 16-byte salt is generated unless one is passed in. PBKDF2 uses SHA-512, 100,000 iterations and a 64-byte key (`3-5`).
- PBKDF2 derives a key.
- The stored format is `salt:hexDigest`.

Opaque tokens (`22-26`):
- The caller receives a random token string such as `cms_<hex>`.
- The system stores only a SHA-256 hash of that token.
- Later comparisons are done by hashing the presented token and matching hashes.

This means the system can identify a token later without storing the raw value.

## How It Connects To Other Files
- `demo-data.ts`
  Uses these helpers to seed safe-ish password and token representations.
- `store.ts`
  Uses `verifyPassword`, `hashPassword`, `createPlainToken`, `hashOpaqueToken`, and `lastFour`.
- `cms-api.ts`
  Depends indirectly on these helpers through token/session resolution in the store.

## Important Design Choices
- Keep password and token logic separate from route handlers
  This reduces copy-paste security bugs.
- Use opaque random tokens rather than structured JWT logic
  This keeps the learning example simple.
- Store token hashes, not plaintext
  This applies to API tokens (`store.ts:527`) and sessions (`store.ts:453`). It does **not** apply to password-reset tokens, which are stored raw on the user (`store.ts:492`), or to webhook secrets, which are stored raw and sent raw as a header (`store.ts:217`).

## Things A Junior Dev Should Notice
- `verifyPassword` returns `false` if the stored format is malformed. That protects callers from unsafe assumptions.
- `lastFour` is for display only, not identity or security.
- `verifyPassword` compares hex strings with `===` (`security.ts:19`), not `crypto.timingSafeEqual`.
- Token lookup hashes the presented value and searches with `find` (`store.ts:548-552`). That is the right shape: the server never needs the plaintext again after issuing it.

## Code Review Lens
Focus on:
- whether security logic stays centralized here
- whether new callers accidentally store plaintext secrets
- whether token or password format changes are rolled out consistently

Watch for:
- comparing raw tokens to hashed tokens
- leaking generated plaintext tokens beyond the one-time creation response
- weakening hashing behavior for convenience
