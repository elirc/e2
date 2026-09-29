import type { NextRequest } from "next/server";

import { registerInvitedUser } from "@/lib/cms/store";
import { badRequest, json } from "@/lib/server/cms-api";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.email || !body?.displayName || !body?.role || !body?.password) {
    return badRequest("Expected email, displayName, role, and password.");
  }

  const result = registerInvitedUser(body);
  if ("error" in result) {
    return badRequest(result.error ?? "Unable to register user.");
  }

  return json(result, { status: 201 });
}
