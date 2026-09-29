import { getLocales, getSettings } from "@/lib/cms/store";
import { env } from "@/lib/config/env";
import { cmsMeta, json } from "@/lib/server/cms-api";

export function GET() {
  return json({
    ...cmsMeta(),
    appName: env.appName,
    settings: getSettings(),
    locales: getLocales(),
  });
}
