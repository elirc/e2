import { AdminShell } from "@/components/admin/admin-shell";

export default function NewContentTypePage() {
  return (
    <AdminShell title="Create Content Type" eyebrow="Builder Wizard">
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-950">Wizard structure</h2>
          <div className="mt-6 space-y-5">
            {[
              ["Step 1", "Define API ID, display name, and whether the type is collection or single."],
              ["Step 2", "Add fields and constraints, then wire relations and reusable components."],
              ["Step 3", "Preview generated routes, permissions, and admin form behavior before publish."],
            ].map(([step, description]) => (
              <div key={step} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">{step}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-slate-50 shadow-sm">
          <h2 className="text-2xl font-semibold">Sample payload</h2>
          <pre className="mt-6 overflow-x-auto rounded-3xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-100">
{`{
  "uid": "api::product.product",
  "apiId": "product",
  "displayName": "Product",
  "kind": "collectionType",
  "draftAndPublish": true,
  "localized": true,
  "fields": [
    { "name": "title", "type": "text", "required": true },
    { "name": "price", "type": "number" },
    { "name": "gallery", "type": "media" }
  ]
}`}
          </pre>
        </article>
      </section>
    </AdminShell>
  );
}
