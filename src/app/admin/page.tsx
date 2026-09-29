import { AdminShell } from "@/components/admin/admin-shell";
import { SummaryCard } from "@/components/shared/summary-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { getDashboardSummary, listAuditLogs, listWebhookDeliveries } from "@/lib/cms/store";

export default function AdminOverviewPage() {
  const summary = getDashboardSummary();
  const auditLogs = listAuditLogs();
  const deliveries = listWebhookDeliveries().slice(0, 4);

  return (
    <AdminShell title="Admin Overview" eyebrow="Control Plane">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Content types" value={summary.contentTypes} detail="Schema changes become available without redeploying the app." />
        <SummaryCard label="Entries" value={summary.entries} detail="Draft, publish, archive, and soft-delete states are modeled in the service layer." />
        <SummaryCard label="Media" value={summary.mediaAssets} detail="Local disk upload flow with metadata capture and variant placeholders." />
        <SummaryCard label="Webhooks" value={summary.webhooks} detail="Delivery attempts and failures are preserved for retries and inspection." />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold text-slate-950">Recent audit activity</h2>
            <StatusBadge tone="info" label="Server-enforced" />
          </div>
          <div className="mt-6 space-y-4">
            {auditLogs.map((item) => (
              <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{item.action}</p>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{item.createdAt}</p>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {item.actor} on {item.entityType} {item.entityId}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Webhook retry queue</h2>
          <div className="mt-6 space-y-4">
            {deliveries.map((delivery) => (
              <div key={delivery.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{delivery.event}</p>
                  <StatusBadge
                    tone={delivery.status === "success" ? "success" : delivery.status === "failed" ? "danger" : "warning"}
                    label={delivery.status}
                  />
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Attempts: {delivery.attemptCount} • Next try: {delivery.nextAttemptAt ?? "none"}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </AdminShell>
  );
}
