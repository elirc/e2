import type { PermissionKey, UserRole } from "@/lib/cms/contracts";

export const rolePermissions: Record<UserRole, PermissionKey[]> = {
  admin: [
    "contentTypes:create",
    "contentTypes:read",
    "contentTypes:update",
    "contentTypes:delete",
    "entries:create",
    "entries:read",
    "entries:update",
    "entries:delete",
    "entries:publish",
    "entries:archive",
    "media:create",
    "media:read",
    "media:update",
    "media:delete",
    "users:manage",
    "roles:manage",
    "settings:manage",
    "webhooks:manage",
    "plugins:manage",
    "tokens:manage",
  ],
  editor: [
    "contentTypes:read",
    "entries:create",
    "entries:read",
    "entries:update",
    "entries:publish",
    "entries:archive",
    "media:create",
    "media:read",
    "media:update",
    "webhooks:read" as PermissionKey,
  ],
  author: [
    "contentTypes:read",
    "entries:create",
    "entries:read",
    "entries:update",
    "media:read",
    "media:create",
  ],
  viewer: ["contentTypes:read", "entries:read", "media:read"],
  service: ["entries:read", "entries:create", "entries:update", "media:read"],
};

export const can = (role: UserRole, permission: PermissionKey) =>
  rolePermissions[role].includes(permission);
