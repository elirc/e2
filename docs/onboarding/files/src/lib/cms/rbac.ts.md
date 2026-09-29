# What This File Is For
This file defines the role-to-permission matrix and the helper used to check it. It is an authorization policy module.

# Why This File Matters
This file is small, but it teaches one of the most important architectural boundaries in the repo: permissions are named centrally and then enforced elsewhere. A junior developer should learn to treat this file as policy, not as a random list.

# Key Exports / Main Units
- `rolePermissions`
  A map from `UserRole` to allowed `PermissionKey[]`.
- `can`
  Checks whether a role includes a specific permission key.

# How It Works
The file takes the `PermissionKey` contract from `contracts.ts` and maps it onto system roles:
- `admin` gets broad manage/create/update/delete permissions
- `editor` gets content and media workflow permissions
- `author` gets narrower content creation and editing rights
- `viewer` is read-only
- `service` is limited to API-style entry/media access

The `can` helper is intentionally tiny. The idea is that permission naming complexity lives in the map, not in the checker.

# How It Connects To Other Files
- `contracts.ts`
  Supplies `PermissionKey` and `UserRole`.
- `store.ts`
  Uses `can` through `canPerform`.
- `cms-api.ts`
  Calls into `canPerform` to enforce route permissions.
- API routes
  Depend on the correctness of this map every time they call `requirePermission`.

# Important Design Choices
- Permission keys are explicit strings instead of booleans on the role
  This scales better as actions multiply.
- Route code does not know role internals
  It asks for a named permission instead.
- Token scope handling is not mixed into this file
  That logic lives in `cms-api.ts`, which keeps user-role policy and token-scope policy separate.

# Things A Junior Dev Should Notice
- There is a cast for `"webhooks:read" as PermissionKey`, even though `PermissionDomain` and `PermissionAction` do not clearly model that path elsewhere. That is a smell worth noticing.
- If you add a new permission string in one place but not this map, authorization may fail silently from the user’s perspective.
- This file says what roles can do, but not where those permissions are enforced. You need to trace route handlers too.

# Code Review Lens
Focus on:
- whether new permissions are named consistently
- whether role changes accidentally broaden access
- whether the permission system still matches the product’s workflow expectations

Watch for:
- one-off string literals that do not fit the `PermissionKey` pattern
- admin-only actions leaking into editor/author roles
- adding permissions here without adding any actual enforcement points

# Common Change Scenarios
- Add a new action like `restore`
  Inspect `contracts.ts`, affected routes, and `cms-api.ts`.
- Change editor workflow rights
  Inspect publish/archive paths and related UI affordances.
- Add a new role
  Inspect actor resolution, seed data, and any role-specific UI assumptions.

# Suggested Exercises
- Find every route that uses `entries:publish` and confirm the permission name matches the policy here.
- Identify one permission that exists here but has limited route coverage.
- Explain why token scopes are not represented as just another role.
- Propose a safer way to handle the `"webhooks:read"` cast.

# Observed Facts vs Inference
Observed facts:
- This file defines a static role-permission map and a simple inclusion check.
- User-role authorization and token-scope authorization are handled in different files.

Inference / likely intent:
- The author wants authorization policy to stay readable and centralized, even if the current implementation is still lightweight.
