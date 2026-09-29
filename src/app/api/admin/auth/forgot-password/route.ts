import type { NextRequest } from "next/server";

import { requestPasswordReset } from "@/lib/cms/store";
import { badRequest, json } from "@/lib/server/cms-api";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.email) {
    return badRequest("Expected email.");
  }

  return json(requestPasswordReset(body.email));
}
