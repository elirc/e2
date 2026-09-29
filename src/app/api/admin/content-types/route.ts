import type { NextRequest } from "next/server";

import { createContentType, listContentTypes } from "@/lib/cms/store";
import { badRequest, json, requirePermission } from "@/lib/server/cms-api";

export function GET(request: NextRequest) {
  const actor = requirePermission(request, "contentTypes:read");
  if (actor instanceof Response) {
    return actor;
  }

  return json({ data: listContentTypes() });
}

export async function POST(request: NextRequest) {
  const actor = requirePermission(request, "contentTypes:create");
  if (actor instanceof Response) {
    return actor;
  }

  const body = await request.json().catch(() => null);
  if (!body?.uid || !body?.apiId || !body?.displayName || !Array.isArray(body?.fields)) {
    return badRequest("Expected uid, apiId, displayName, and fields.");
  }

  return json(
    {
      data: createContentType({
        uid: body.uid,
        apiId: body.apiId,
        displayName: body.displayName,
        description: body.description ?? "",
        kind: body.kind ?? "collectionType",
        draftAndPublish: Boolean(body.draftAndPublish),
        localized: Boolean(body.localized),
        fields: body.fields,
      }),
    },
    { status: 201 },
  );
}
