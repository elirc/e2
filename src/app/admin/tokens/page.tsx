import { AdminShell } from "@/components/admin/admin-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { listApiTokens } from "@/lib/cms/store";

export default function TokensPage() {
  const tokens = listApiTokens();

  return (
    <AdminShell title="API Tokens" eyebrow="Machine Access">
      <section className="space-y-4">
        {tokens.map((token) => (
          <article key={token.id} className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">{token.label}</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {token.name} • ****{token.lastFour}
                </p>
              </div>
              <StatusBadge tone={token.revokedAt ? "danger" : "success"} label={token.revokedAt ? "Revoked" : "Active"} />
            </div>
            <p className="mt-4 text-sm text-slate-600">Scopes: {token.scopes.join(", ")}</p>
          </article>
        ))}
      </section>
    </AdminShell>
  );
}
