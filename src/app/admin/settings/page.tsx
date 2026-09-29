import { AdminShell } from "@/components/admin/admin-shell";
import { getLocales, getSettings, listPlugins } from "@/lib/cms/store";

export default function SettingsPage() {
  const settings = getSettings();
  const locales = getLocales();
  const plugins = listPlugins();

  return (
    <AdminShell title="System Settings" eyebrow="Configuration">
      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Global settings</h2>
          <div className="mt-6 space-y-4 text-sm text-slate-600">
            <p>Site name: {settings.siteName}</p>
            <p>Description: {settings.siteDescription}</p>
            <p>Timezone: {settings.timezone}</p>
            <p>Default locale: {settings.defaultLocale}</p>
            <p>Allowed origins: {settings.allowedOrigins.join(", ")}</p>
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Locales</h2>
          <div className="mt-6 space-y-4 text-sm text-slate-600">
            {locales.map((locale) => (
              <p key={locale.code}>
                {locale.code} • {locale.displayName} {locale.isDefault ? "(default)" : ""}
              </p>
            ))}
          </div>
        </article>
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold text-slate-950">Plugin status</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plugins.map((plugin) => (
            <div key={plugin.name} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">{plugin.displayName}</p>
              <p className="mt-2 text-sm text-slate-600">{plugin.description}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                {plugin.version} • {plugin.status}
              </p>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
