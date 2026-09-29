import type { NextRequest } from "next/server";

import { createEntry, listEntries } from "@/lib/cms/store";
import { badRequest, json, notFound, requirePermission, resolveActor } from "@/lib/server/cms-api";
import { canPerform } from "@/lib/cms/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const { uid } = await context.params;
  const query = new URLSearchParams(request.nextUrl.searchParams);
  if (query.get("publicationState") === "preview") {
    const actor = resolveActor(request);
    const canPreview = actor?.kind === "token"
      ? actor.scopes.includes("read") || actor.scopes.includes("manage")
      : actor?.kind === "user" && canPerform(actor.user.id, "entries:read");
    if (!canPreview) query.delete("publicationState");
  }
  const result = listEntries(uid, query);
  return result ? json(result) : notFound("Content type not found.");
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> },
) {
  const actor = requirePermission(request, "entries:create");
  if (actor instanceof Response) {
    return actor;
  }

  const { uid } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body?.values) {
    return badRequest("Expected values object.");
  }

  const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
  const result = await createEntry(uid, body.values, actorName, body.locale);
  if ("error" in result) {
    return badRequest(result.error ?? "Unable to create entry.");
  }

  return json({ data: result.data }, { status: 201 });
}
