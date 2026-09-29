# What This File Is For
This file provides route-layer server helpers: JSON response helpers, actor resolution, permission enforcement, and system metadata. It is a server-boundary helper module.

# Why This File Matters
This file teaches where HTTP concerns should stop and domain logic should begin. It also shows how this codebase distinguishes between authentication and authorization.

# Key Exports / Main Units
- `SESSION_COOKIE`
  The cookie name used for local session auth.
- `RequestActor`
  Union describing the kinds of callers the app recognizes.
- `json`, `notFound`, `badRequest`, `forbidden`, `unauthorized`
  Small response helpers to keep routes consistent.
- `resolveActor`
  Resolves the request as a user session, API token, or demo-role shortcut.
- `requirePermission`
  Enforces authorization for route handlers.
- `cmsMeta`
  Returns version/features/plugin metadata for system endpoints.

# How It Works
`resolveActor` checks callers in order:
1. bearer token in `Authorization`
2. session cookie
3. `x-demo-role` admin shortcut

`requirePermission` then branches by actor kind:
- token actors are checked through token scopes
- user actors are checked through `canPerform`, which delegates to RBAC

This means the file is intentionally separating:
- identity resolution
- actor typing
- permission enforcement
- HTTP response shaping

# How It Connects To Other Files
- `store.ts`
  Supplies token/session resolution and role-permission checks.
- `rbac.ts`
  Is used indirectly through `canPerform`.
- Route handlers under `src/app/api`
  Use these helpers for most boundary behavior.
- `src/app/page.tsx` and `/api/system/meta`
  Read `cmsMeta`.

# Important Design Choices
- Keep auth helpers out of individual routes
  This avoids duplicated permission logic.
- Treat user sessions and API tokens as different actor kinds
  This makes it harder to accidentally blur their permissions.
- Provide small response helpers
  This keeps route handlers focused on control flow.

# Things A Junior Dev Should Notice
- `resolveActor` returning an actor is not enough; `requirePermission` still has to check what that actor is allowed to do.
- Token authorization is scope-based, not role-based.
- The `x-demo-role` shortcut is useful for a learning app, but it would be risky in a production deployment if left enabled.

# Code Review Lens
Focus on:
- whether new routes consistently use `requirePermission`
- whether actor resolution order is intentional
- whether token-scope rules are too broad or too narrow

Watch for:
- adding convenience shortcuts that weaken the auth boundary
- returning different response shapes for similar errors
- expanding token powers without carefully reviewing scope mapping

# Common Change Scenarios
- Add a new protected route
  Inspect which permission key it should require and whether tokens should ever be allowed.
- Add a new actor type
  Inspect `RequestActor`, `resolveActor`, and every route calling `requirePermission`.
- Harden auth behavior
  Inspect cookie options, session resolution, and demo shortcuts.

# Suggested Exercises
- Trace one request that authenticates with a cookie and one that authenticates with a bearer token.
- Explain why `requirePermission` exists even though `resolveActor` already authenticates.
- Identify one route that is intentionally public and one that is intentionally protected.
- Propose how you would disable the demo-role shortcut in production.

# Observed Facts vs Inference
Observed facts:
- This file centralizes route-layer actor resolution and permission enforcement.
- It distinguishes between session users and token actors.

Inference / likely intent:
- The repo wants routes to stay thin and consistent by pushing repeated HTTP/auth logic into one boundary module.
