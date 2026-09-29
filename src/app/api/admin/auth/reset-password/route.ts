import type { NextRequest } from "next/server";

import { resetPassword } from "@/lib/cms/store";
import { badRequest, json } from "@/lib/server/cms-api";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.token || !body?.password) {
    return badRequest("Expected token and password.");
  }

  const result = resetPassword(body.token, body.password);
  if ("error" in result) {
    return badRequest(result.error ?? "Unable to reset password.");
  }

  return json(result);
}
