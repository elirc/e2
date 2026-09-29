import type { NextRequest } from "next/server";

import { createWebhook, listWebhookDeliveries, listWebhooks } from "@/lib/cms/store";
import { badRequest, json, requirePermission } from "@/lib/server/cms-api";

export function GET(request: NextRequest) {
  const actor = requirePermission(request, "webhooks:manage");
  if (actor instanceof Response) {
    return actor;
  }

  return json({
    data: listWebhooks(),
    deliveries: listWebhookDeliveries(),
  });
}

export async function POST(request: NextRequest) {
  const actor = requirePermission(request, "webhooks:manage");
  if (actor instanceof Response) {
    return actor;
  }

  const body = await request.json().catch(() => null);
  if (!body?.name || !body?.url || !Array.isArray(body?.events)) {
    return badRequest("Expected name, url, and events.");
  }

  return json(
    {
      data: createWebhook({
        name: body.name,
        url: body.url,
        events: body.events,
        isActive: body.isActive ?? true,
        secret: body.secret ?? "",
      }),
    },
    { status: 201 },
  );
}
