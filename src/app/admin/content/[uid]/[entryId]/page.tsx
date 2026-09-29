import { AdminShell } from "@/components/admin/admin-shell";
import { EntryFormPreview } from "@/components/content/entry-form-preview";
import { getContentType, getEntry, listRevisions } from "@/lib/cms/store";

export default async function ContentEntryPage({
  params,
}: {
  params: Promise<{ uid: string; entryId: string }>;
}) {
  const { uid, entryId } = await params;
  const contentType = getContentType(uid);
  const entry = getEntry(uid, entryId);

  if (!contentType || !entry) {
    return (
      <AdminShell title="Entry not found" eyebrow="Content Editor">
        <section className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm">
          The requested entry could not be found.
        </section>
      </AdminShell>
    );
  }

  const revisions = listRevisions(entry.id);

  return (
    <AdminShell title={`Editing ${contentType.displayName}`} eyebrow="Dynamic Form">
      <EntryFormPreview contentType={contentType} entry={entry} />

      <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
        <h2 className="text-2xl font-semibold text-slate-950">Revision history</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {revisions.map((revision) => (
            <div key={revision.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Version {revision.version}</p>
              <p className="mt-2 text-sm text-slate-600">{revision.changeSummary}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                {revision.actor} • {revision.createdAt}
              </p>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
