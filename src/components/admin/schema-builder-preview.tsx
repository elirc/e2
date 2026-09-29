import type { ContentTypeDefinition } from "@/lib/cms/contracts";
import { StatusBadge } from "@/components/shared/status-badge";

export function SchemaBuilderPreview({ contentType }: { contentType: ContentTypeDefinition }) {
  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-950">{contentType.displayName}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{contentType.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="info" label={contentType.kind === "singleType" ? "Single Type" : "Collection"} />
          <StatusBadge tone={contentType.localized ? "success" : "neutral"} label={contentType.localized ? "Localized" : "Default locale"} />
          <StatusBadge
            tone={contentType.draftAndPublish ? "warning" : "neutral"}
            label={contentType.draftAndPublish ? "Draft & Publish" : "Immediate publish"}
          />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs uppercase tracking-[0.18em] text-slate-500">
              <th className="px-4 py-3">Field</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Constraints</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {contentType.fields.map((field) => (
              <tr key={field.id}>
                <td className="px-4 py-4">
                  <p className="font-medium text-slate-950">{field.displayName}</p>
                  <p className="text-sm text-slate-500">{field.name}</p>
                </td>
                <td className="px-4 py-4 text-sm text-slate-700">{field.type}</td>
                <td className="px-4 py-4 text-sm text-slate-600">
                  {[
                    field.required ? "required" : null,
                    field.unique ? "unique" : null,
                    field.pattern ? `pattern ${field.pattern}` : null,
                    field.enumValues?.length ? `enum ${field.enumValues.join(", ")}` : null,
                    field.relation ? `${field.relation.relation} -> ${field.relation.target}` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ") || "No explicit constraints"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
