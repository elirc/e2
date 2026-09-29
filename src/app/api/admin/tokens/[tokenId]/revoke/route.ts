import type { NextRequest } from "next/server";

import { revokeApiToken } from "@/lib/cms/store";
import { json, notFound, requirePermission } from "@/lib/server/cms-api";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ tokenId: string }> },
) {
  const actor = requirePermission(request, "tokens:manage");
  if (actor instanceof Response) {
    return actor;
  }

  const { tokenId } = await context.params;
  const token = revokeApiToken(tokenId);
  return token ? json({ data: token }) : notFound("Token not found.");
}
