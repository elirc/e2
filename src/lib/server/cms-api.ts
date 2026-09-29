import { NextResponse, type NextRequest } from "next/server";

import type { PermissionKey, TokenScope, UserRecord } from "@/lib/cms/contracts";
import {
  canPerform,
  getDemoCredentials,
  listPlugins,
  resolveApiToken,
  resolveSession,
} from "@/lib/cms/store";
import { env } from "@/lib/config/env";

export const SESSION_COOKIE = "northstar_session";

export type RequestActor =
  | { kind: "user"; user: UserRecord }
  | { kind: "token"; scopes: TokenScope[]; label: string }
  | null;

type AuthenticatedActor = Exclude<RequestActor, null>;

export const json = (body: unknown, init?: ResponseInit) =>
  NextResponse.json(body, init);

export const notFound = (message: string) =>
  json({ error: message }, { status: 404 });

export const badRequest = (message: string) =>
  json({ error: message }, { status: 400 });

export const forbidden = (message = "Forbidden") =>
  json({ error: message }, { status: 403 });

export const unauthorized = (message = "Unauthorized") =>
  json({ error: message }, { status: 401 });

export const resolveActor = (request: NextRequest): RequestActor => {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = resolveApiToken(authHeader.slice("Bearer ".length).trim());
    if (token) {
      return {
        kind: "token",
        scopes: token.scopes,
        label: token.label,
      };
    }
  }

  const cookieToken = request.cookies.get(SESSION_COOKIE)?.value;
  if (cookieToken) {
    const user = resolveSession(cookieToken);
    if (user) {
      return { kind: "user", user };
    }
  }

  const demoRole = request.headers.get("x-demo-role");
  if (env.demoRoleAuthEnabled && demoRole === "admin") {
    const credentials = getDemoCredentials();
    return {
      kind: "user",
      user: {
        id: "user_admin",
        email: credentials.admin.email,
        displayName: "Ada Maintainer",
        role: "admin",
        passwordHash: "",
        status: "active",
      },
    };
  }

  return null;
};

export const requirePermission = (
  request: NextRequest,
  permission: PermissionKey,
): AuthenticatedActor | Response => {
  const actor = resolveActor(request);
  if (!actor) {
    return unauthorized();
  }

  if (actor.kind === "token") {
    const action = permission.split(":")[1];
    const canRead = action === "read" && actor.scopes.includes("read");
    const canWrite =
      ["create", "update", "delete", "publish", "archive"].includes(action) &&
      actor.scopes.includes("write");

    if (canRead || canWrite || actor.scopes.includes("manage")) {
      return actor;
    }

    return forbidden("Token scope does not allow this action.");
  }

  if (!canPerform(actor.user.id, permission)) {
    return forbidden(`Missing permission: ${permission}`);
  }

  return actor;
};

export const cmsMeta = () => ({
  version: "0.1.0-learning-mvp",
  features: [
    "local-auth",
    "rbac",
    "dynamic-content-types",
    "entry-revisions",
    "rest-content-api",
    "media-upload",
    "webhook-retry-log",
    "plugin-scaffold",
  ],
  plugins: listPlugins(),
});
