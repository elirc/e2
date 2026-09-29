import { SummaryCard } from "@/components/shared/summary-card";
import { getDemoCredentials, getSettings } from "@/lib/cms/store";

export default function SetupPage() {
  const settings = getSettings();
  const credentials = getDemoCredentials();

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fff7ed_0%,#eff6ff_100%)] px-6 py-8">
      <main className="mx-auto max-w-6xl space-y-8">
        <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-600">First-run bootstrap</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Initial admin setup flow</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">
            The production version would lock the platform behind an initialization wizard until the
            first admin account, database connection, upload provider, and email sender are set.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <SummaryCard label="Default locale" value={settings.defaultLocale} detail="Used when new entries are created without an explicit locale." />
          <SummaryCard label="Page limit" value={settings.maxPageSize} detail="Configurable response cap for list endpoints." />
          <SummaryCard label="Email sender" value={settings.emailFrom} detail="Transactional email origin for invites and resets." />
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-8 shadow-sm">
            <h2 className="text-2xl font-semibold text-slate-950">Bootstrap checklist</h2>
            <ol className="mt-6 space-y-4 text-sm leading-6 text-slate-600">
              <li>1. Read environment variables from `.env.example` and validate host, port, and database URL.</li>
              <li>2. Prompt for the first admin user if no users exist.</li>
              <li>3. Persist site metadata, locale defaults, and upload provider settings.</li>
              <li>4. Enable local auth immediately and gate optional OAuth providers behind config.</li>
              <li>5. Seed demo content and plugin defaults for a learning-friendly local instance.</li>
            </ol>
          </article>

          <article className="rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-slate-50 shadow-sm">
            <h2 className="text-2xl font-semibold">Seeded local login</h2>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              This learning scaffold starts with a seeded admin so the project is easy to explore.
            </p>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/5 p-5 text-sm">
              <p>{credentials.admin.email}</p>
              <p className="mt-2 font-mono text-orange-200">{credentials.admin.password}</p>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
