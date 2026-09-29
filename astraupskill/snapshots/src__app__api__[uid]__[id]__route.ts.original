import type { NextRequest } from "next/server";

import {
  archiveEntry,
  deleteEntry,
  getEntry,
  publishEntry,
  unpublishEntry,
  updateEntry,
} from "@/lib/cms/store";
import { badRequest, json, notFound, requirePermission } from "@/lib/server/cms-api";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string; id: string }> },
) {
  const { uid, id } = await context.params;
  const entry = getEntry(uid, id);
  return entry ? json({ data: entry }) : notFound("Entry not found.");
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ uid: string; id: string }> },
) {
  const { uid, id } = await context.params;
  const action = request.nextUrl.searchParams.get("action");

  if (action === "publish") {
    const actor = requirePermission(request, "entries:publish");
    if (actor instanceof Response) {
      return actor;
    }

    const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
    const entry = await publishEntry(uid, id, actorName);
    return entry ? json({ data: entry }) : notFound("Entry not found.");
  }

  if (action === "unpublish") {
    const actor = requirePermission(request, "entries:publish");
    if (actor instanceof Response) {
      return actor;
    }

    const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
    const entry = await unpublishEntry(uid, id, actorName);
    return entry ? json({ data: entry }) : notFound("Entry not found.");
  }

  if (action === "archive") {
    const actor = requirePermission(request, "entries:archive");
    if (actor instanceof Response) {
      return actor;
    }

    const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
    const entry = archiveEntry(uid, id, actorName);
    return entry ? json({ data: entry }) : notFound("Entry not found.");
  }

  const actor = requirePermission(request, "entries:update");
  if (actor instanceof Response) {
    return actor;
  }

  const body = await request.json().catch(() => null);
  if (!body?.values) {
    return badRequest("Expected values object.");
  }

  const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
  const result = await updateEntry(uid, id, body.values, actorName);
  if ("error" in result) {
    return badRequest(result.error ?? "Unable to update entry.");
  }

  return json({ data: result.data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ uid: string; id: string }> },
) {
  const actor = requirePermission(request, "entries:delete");
  if (actor instanceof Response) {
    return actor;
  }

  const { uid, id } = await context.params;
  const actorName = actor.kind === "user" ? actor.user.displayName : actor.label;
  const entry = await deleteEntry(uid, id, actorName);
  return entry ? json({ data: entry }) : notFound("Entry not found.");
}
