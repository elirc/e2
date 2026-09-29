# What This File Is For
This file implements the local admin login endpoint. It is an API entry point.

# Why This File Matters
It is one of the clearest examples of the route pattern used in this repo: parse request, validate inputs, delegate to the store/service layer, then shape the response and cookie. It is also the main bridge between auth logic and HTTP state.

# Key Exports / Main Units
- `POST`
  Accepts email/password login requests and issues a session cookie on success.

# How It Works
The handler does four things:
1. Parse JSON from the request body.
2. Validate that `email` and `password` are present.
3. Call `authenticateLocalUser` in `store.ts`.
4. If successful, return user info and set the `northstar_session` cookie.

Important branches:
- malformed body or missing fields -> `400 badRequest`
- invalid credentials -> `401 unauthorized`
- valid credentials -> JSON response plus cookie

# How It Connects To Other Files
- `src/lib/cms/store.ts`
  Owns the actual login check and session creation.
- `src/lib/server/cms-api.ts`
  Supplies response helpers and the cookie constant.
- `src/lib/cms/security.ts`
  Is used indirectly via password verification in the store.

# Important Design Choices
- Keep the route thin
  The route does not verify passwords itself.
- Return limited user info
  The response includes identity and role data, not internal auth state.
- Set cookie in the route layer
  That is appropriate because cookies are an HTTP concern, not a domain concern.

# Things A Junior Dev Should Notice
- This route does not rate limit, even though the environment config suggests that is a future concern.
- The cookie is `httpOnly`, which is a good security instinct.
- `secure: false` is acceptable for local development but should be revisited for production.

# Code Review Lens
Focus on:
- whether sensitive data stays out of the response
- whether cookie settings match deployment expectations
- whether malformed JSON or missing fields are handled consistently

Watch for:
- returning the raw session token in JSON as well as the cookie
- silently treating missing fields as empty strings
- moving auth decisions out of the store and duplicating logic here

# Common Change Scenarios
- Add rate limiting or lockout behavior
  Inspect env config, route boundary helpers, and audit logging.
- Add OAuth login alongside local login
  Inspect actor resolution, session creation, and how roles are assigned to new users.
- Change session cookie behavior
  Inspect `cms-api.ts`, session resolution, and any frontend expectations.

# Suggested Exercises
- Trace a successful login from this route into `authenticateLocalUser`.
- List which security decisions are made here versus in `store.ts`.
- Propose one failure-mode test for malformed JSON.
- Explain why cookie creation belongs here and not in `security.ts`.

# Observed Facts vs Inference
Observed facts:
- This route only supports `POST`.
- It validates email/password presence, delegates login, and sets a cookie on success.

Inference / likely intent:
- The route is meant to model a clean API/controller boundary for auth even before a full auth framework is added.
