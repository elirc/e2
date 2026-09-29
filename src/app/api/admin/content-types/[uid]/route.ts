import type { NextRequest } from "next/server";

import { deleteContentType, getContentType, updateContentType } from "@/lib/cms/store";
import { badRequest, json, notFound, requirePermission } from "@/lib/server/cms-api";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const actor = requirePermission(request, "contentTypes:read");
  if (actor instanceof Response) {
    return actor;
  }

  const { uid } = await context.params;
  const contentType = getContentType(uid);
  return contentType ? json({ data: contentType }) : notFound("Content type not found.");
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const actor = requirePermission(request, "contentTypes:update");
  if (actor instanceof Response) {
    return actor;
  }

  const { uid } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body) {
    return badRequest("Expected JSON patch body.");
  }

  const updated = updateContentType(uid, body);
  return updated ? json({ data: updated }) : notFound("Content type not found.");
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const actor = requirePermission(request, "contentTypes:delete");
  if (actor instanceof Response) {
    return actor;
  }

  const { uid } = await context.params;
  return deleteContentType(uid) ? json({ ok: true }) : notFound("Content type not found.");
}
