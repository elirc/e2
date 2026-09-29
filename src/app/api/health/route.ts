import { getDashboardSummary } from "@/lib/cms/store";
import { json } from "@/lib/server/cms-api";

export function GET() {
  return json({
    ok: true,
    status: "healthy",
    summary: getDashboardSummary(),
    checkedAt: new Date().toISOString(),
  });
}
