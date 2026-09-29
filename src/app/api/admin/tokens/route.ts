import type { NextRequest } from "next/server";

import { issueApiToken, listApiTokens } from "@/lib/cms/store";
import { badRequest, json, requirePermission } from "@/lib/server/cms-api";

export function GET(request: NextRequest) {
  const actor = requirePermission(request, "tokens:manage");
  if (actor instanceof Response) {
    return actor;
  }

  return json({ data: listApiTokens() });
}

export async function POST(request: NextRequest) {
  const actor = requirePermission(request, "tokens:manage");
  if (actor instanceof Response) {
    return actor;
  }

  const body = await request.json().catch(() => null);
  if (!body?.name || !body?.label || !Array.isArray(body?.scopes)) {
    return badRequest("Expected name, label, and scopes.");
  }

  return json(
    {
      data: issueApiToken({
        name: body.name,
        label: body.label,
        scopes: body.scopes,
        expiresAt: body.expiresAt ?? null,
      }),
    },
    { status: 201 },
  );
}
