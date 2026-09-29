import type { NextRequest } from "next/server";

import { authenticateLocalUser } from "@/lib/cms/store";
import { badRequest, json, SESSION_COOKIE, unauthorized } from "@/lib/server/cms-api";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.email || !body?.password) {
    return badRequest("Expected email and password.");
  }

  const session = authenticateLocalUser(body.email, body.password);
  if (!session) {
    return unauthorized("Invalid email or password.");
  }

  const response = json({
    user: {
      id: session.user.id,
      email: session.user.email,
      displayName: session.user.displayName,
      role: session.user.role,
    },
  });

  response.cookies.set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
