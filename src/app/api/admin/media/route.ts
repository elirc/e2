import type { NextRequest } from "next/server";

import { createMediaAsset, listMedia } from "@/lib/cms/store";
import { badRequest, json, requirePermission } from "@/lib/server/cms-api";

export const runtime = "nodejs";

export function GET(request: NextRequest) {
  const actor = requirePermission(request, "media:read");
  if (actor instanceof Response) {
    return actor;
  }

  return json(listMedia());
}

export async function POST(request: NextRequest) {
  const actor = requirePermission(request, "media:create");
  if (actor instanceof Response) {
    return actor;
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return badRequest("Expected multipart form-data with a file field.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const asset = await createMediaAsset({
    fileName: file.name,
    originalName: file.name,
    mimeType: file.type || "application/octet-stream",
    buffer: arrayBuffer,
    altText: String(formData?.get("altText") ?? ""),
    caption: String(formData?.get("caption") ?? ""),
    folder: String(formData?.get("folder") ?? "uploads"),
    isPrivate: String(formData?.get("isPrivate") ?? "false") === "true",
  });

  return json({ data: asset }, { status: 201 });
}
