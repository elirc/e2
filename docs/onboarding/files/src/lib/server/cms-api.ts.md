# `src/lib/server/cms-api.ts`

## What This File Is For
This file provides route-layer server helpers: JSON response helpers, actor resolution, permission enforcement, and system metadata. It is a server-boundary helper module.

## Why This File Matters
This file teaches where HTTP concerns should stop and domain logic should begin. It also shows how this codebase distinguishes between authentication and authorization.

## Key Exports / Main Units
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

## How It Works
`resolveActor` (`cms-api.ts:37-75`) tries three sources in order and returns the first match:
1. `Authorization: Bearer <token>`. The token is hashed and looked up with `resolveApiToken` (`40`), which rejects revoked and expired tokens (`store.ts:548-560`). The result is `{ kind: "token", scopes, label }`.
2. The `northstar_session` cookie. `resolveSession` (`52`) rejects expired sessions. The result is `{ kind: "user", user }`.
3. `x-demo-role: admin` (`58-72`), but only when `env.demoRoleAuthEnabled` is true. `src/lib/config/env.ts:16` sets that flag only if `CMS_ENABLE_DEMO_ROLE === "true"` **and** `NODE_ENV !== "production"`, so it is off by default. `tests/cms-boundaries.test.ts:56-58` asserts it is disabled.

An invalid bearer token does not fail the request. Resolution falls through to the cookie, then to anonymous (`null`).

`requirePermission` (`77-105`) returns either the actor or a ready-made `Response`. Callers check `actor instanceof Response`.
- No actor: 401 (`82-84`).
- Token actor: the permission's **verb** is mapped to a scope (`86-97`). `*:read` needs `read`. `create`, `update`, `delete`, `publish` and `archive` need `write`. `manage` scope allows everything. The domain half of the key (`entries`, `contentTypes`, `tokens`, ...) is ignored.
- User actor: `canPerform(user.id, permission)`, which uses the role table in `rbac.ts` (`100-102`).

`cmsMeta` (`107-120`) feeds `GET /api/system/meta` and the plugin count on `src/app/page.tsx:54`.

## How It Connects To Other Files
- `store.ts`
  Supplies token/session resolution and role-permission checks.
- `rbac.ts`
  Is used indirectly through `canPerform`.
- Route handlers under `src/app/api`
  Use these helpers for most boundary behavior.
- `src/app/page.tsx` and `src/app/api/system/meta/route.ts`
  Read `cmsMeta`.
- `src/lib/config/env.ts`
  Gates the demo-role shortcut.

## Important Design Choices
- Keep auth helpers out of individual routes
  This avoids duplicated permission logic.
- Treat user sessions and API tokens as different actor kinds
  This makes it harder to accidentally blur their permissions.
- Provide small response helpers
  This keeps route handlers focused on control flow.

## Things A Junior Dev Should Notice
- `resolveActor` returning an actor is not enough; `requirePermission` still has to check what that actor is allowed to do.
- Token authorization is scope-based, not role-based.
- The `x-demo-role` shortcut is env-gated and refused in production builds, but it still mints an admin actor with no password when enabled.
- Because token checks look only at the verb, a `write`-scope token passes `contentTypes:create`, `contentTypes:update` and `contentTypes:delete`. Only admins have those as a role.
- Not every mutating route calls `requirePermission`. `src/app/api/admin/auth/register`, `forgot-password` and `reset-password` are anonymous by design, and the admin pages under `src/app/admin` never call `resolveActor` at all.

## Code Review Lens
Focus on:
- whether new routes consistently use `requirePermission`
- whether actor resolution order is intentional
- whether token-scope rules are too broad or too narrow (domain-blind verb mapping, `86-97`)

Watch for:
- adding convenience shortcuts that weaken the auth boundary
- returning different response shapes for similar errors
- expanding token powers without carefully reviewing scope mapping
