import type { NextRequest } from "next/server";

import { testWebhook } from "@/lib/cms/store";
import { json, notFound, requirePermission } from "@/lib/server/cms-api";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const actor = requirePermission(request, "webhooks:manage");
  if (actor instanceof Response) {
    return actor;
  }

  const { id } = await context.params;
  const delivery = await testWebhook(id);
  return delivery ? json({ data: delivery }) : notFound("Webhook not found.");
}
