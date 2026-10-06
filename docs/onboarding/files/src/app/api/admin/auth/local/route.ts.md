# `src/app/api/admin/auth/local/route.ts`

## What This File Is For
This file implements the local admin login endpoint. It is an API entry point.

## Why This File Matters
It is one of the clearest examples of the route pattern used in this repo: parse request, validate inputs, delegate to the store/service layer, then shape the response and cookie. It is also the main bridge between auth logic and HTTP state.

## Key Exports / Main Units
- `POST`
  Accepts email/password login requests and issues a session cookie on success.

## How It Works
The handler (`route.ts:6-35`) does four things:
1. Parse JSON from the request body. A parse failure becomes `null` (`7`).
2. Require truthy `email` and `password` (`8-10`).
3. Call `authenticateLocalUser` (`12`). It compares the email case-insensitively, checks the password with PBKDF2, stores a **hash** of a new random session token with a 7-day expiry, and audits the login (`store.ts:443-459`).
4. Return `{ user: { id, email, displayName, role } }` and set the plaintext token as the `northstar_session` cookie (`17-32`). The token itself never appears in the JSON body.

Important branches:
- malformed body or missing fields -> `400 badRequest`
- invalid credentials -> `401 unauthorized`
- valid credentials -> JSON response plus cookie

## How It Connects To Other Files
- `src/lib/cms/store.ts`
  Owns the actual login check and session creation.
- `src/lib/server/cms-api.ts`
  Supplies response helpers and the cookie constant.
- `src/lib/cms/security.ts`
  Is used indirectly via password verification in the store.

## Important Design Choices
- Keep the route thin
  The route does not verify passwords itself.
- Return limited user info
  The response includes identity and role data, not internal auth state.
- Set cookie in the route layer
  That is appropriate because cookies are an HTTP concern, not a domain concern.

## Things A Junior Dev Should Notice
- This route does not rate limit. `env.authRateLimitPerMinute` (`src/lib/config/env.ts:24-27`) is defined but nothing in `src` reads it.
- `authenticateLocalUser` does not look at `user.status`, so an `"invited"` user can log in like an active one.
- Unknown email and wrong password both return the same 401 message, but the unknown-email path skips PBKDF2. That makes it measurably faster, which leaks which emails exist through timing.
- The cookie is `httpOnly`, which is a good security instinct.
- `secure: false` is acceptable for local development but should be revisited for production.

## Code Review Lens
Focus on:
- whether sensitive data stays out of the response
- whether cookie settings match deployment expectations
- whether malformed JSON or missing fields are handled consistently

Watch for:
- returning the raw session token in JSON as well as the cookie
- silently treating missing fields as empty strings
- moving auth decisions out of the store and duplicating logic here
