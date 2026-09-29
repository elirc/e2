import type { ContentTypeDefinition, EntryRecord } from "@/lib/cms/contracts";
import { StatusBadge } from "@/components/shared/status-badge";

const renderValue = (value: unknown) => {
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value, null, 2);
  }

  return String(value ?? "");
};

export function EntryFormPreview({
  contentType,
  entry,
}: {
  contentType: ContentTypeDefinition;
  entry: EntryRecord;
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">{contentType.displayName} editor</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Dynamic form rendering from schema metadata, with validation and workflow affordances.
            </p>
          </div>
          <StatusBadge
            tone={entry.status === "published" ? "success" : entry.status === "draft" ? "warning" : "neutral"}
            label={entry.status}
          />
        </div>

        <div className="mt-6 space-y-5">
          {contentType.fields.map((field) => (
            <label key={field.id} className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-800">{field.displayName}</span>
              {field.type === "boolean" ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  {String(entry.values[field.name] ?? false)}
                </div>
              ) : field.type === "markdown" || field.type === "richText" || field.type === "json" ? (
                <pre className="overflow-x-auto rounded-3xl border border-slate-200 bg-slate-950 p-4 text-sm leading-6 text-slate-100">
                  {renderValue(entry.values[field.name])}
                </pre>
              ) : (
                <input
                  readOnly
                  value={renderValue(entry.values[field.name])}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none"
                />
              )}
            </label>
          ))}
        </div>
      </article>

      <aside className="space-y-5">
        <article className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-950">Workflow</h3>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <p>Locale: {entry.locale}</p>
            <p>Version: {entry.version}</p>
            <p>Updated by: {entry.updatedBy}</p>
            <p>Published at: {entry.publishedAt ?? "Not published"}</p>
          </div>
        </article>

        <article className="rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-slate-50 shadow-sm">
          <h3 className="text-lg font-semibold">Action rail</h3>
          <div className="mt-4 grid gap-3 text-sm">
            <button className="rounded-2xl bg-orange-500 px-4 py-3 font-semibold text-white">Save draft</button>
            <button className="rounded-2xl border border-white/15 px-4 py-3 font-semibold text-white">Publish</button>
            <button className="rounded-2xl border border-white/15 px-4 py-3 font-semibold text-white">Restore revision</button>
          </div>
        </article>
      </aside>
    </section>
  );
}
