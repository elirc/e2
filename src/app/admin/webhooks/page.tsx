import { AdminShell } from "@/components/admin/admin-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { listWebhookDeliveries, listWebhooks } from "@/lib/cms/store";

export default function WebhooksPage() {
  const webhooks = listWebhooks();
  const deliveries = listWebhookDeliveries().slice(0, 6);

  return (
    <AdminShell title="Webhooks" eyebrow="Integrations">
      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Registered endpoints</h2>
          <div className="mt-6 space-y-4">
            {webhooks.map((webhook) => (
              <div key={webhook.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{webhook.name}</p>
                  <StatusBadge tone={webhook.isActive ? "success" : "neutral"} label={webhook.isActive ? "Active" : "Disabled"} />
                </div>
                <p className="mt-2 text-sm text-slate-600">{webhook.url}</p>
                <p className="mt-2 text-sm text-slate-500">{webhook.events.join(", ")}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Delivery log</h2>
          <div className="mt-6 space-y-4">
            {deliveries.map((delivery) => (
              <div key={delivery.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{delivery.event}</p>
                  <StatusBadge
                    tone={delivery.status === "success" ? "success" : delivery.status === "failed" ? "danger" : "warning"}
                    label={delivery.status}
                  />
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Attempts: {delivery.attemptCount} • HTTP {delivery.responseCode ?? "n/a"}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </AdminShell>
  );
}
