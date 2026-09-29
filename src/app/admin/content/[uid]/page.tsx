import Link from "next/link";

import { AdminShell } from "@/components/admin/admin-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { getContentType, getStoreSnapshot } from "@/lib/cms/store";

export default async function ContentEntriesPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = await params;
  const contentType = getContentType(uid);
  const entries = getStoreSnapshot().entries.filter((entry) => entry.contentTypeUid === contentType?.uid);

  if (!contentType) {
    return (
      <AdminShell title="Missing content type" eyebrow="Entries">
        <section className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm">
          Unknown content type: {uid}
        </section>
      </AdminShell>
    );
  }

  return (
    <AdminShell title={`${contentType.displayName} entries`} eyebrow="Content Lifecycle">
      <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">Entries</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Draft, publish, archive, delete, and localized editing are all modeled per entry.
            </p>
          </div>
          <Link href={`/api/${contentType.apiId}?publicationState=preview&locale=en`} className="rounded-2xl border border-slate-300 px-5 py-3 font-semibold text-slate-700">
            View API
          </Link>
        </div>
      </section>

      <section className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white/85 shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-500">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Locale</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Version</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-4">
                  <Link href={`/admin/content/${contentType.apiId}/${entry.id}`} className="font-semibold text-slate-900">
                    {String(entry.values.title ?? entry.values.name ?? entry.values.heading ?? entry.id)}
                  </Link>
                </td>
                <td className="px-4 py-4 text-sm text-slate-600">{entry.locale}</td>
                <td className="px-4 py-4">
                  <StatusBadge
                    tone={entry.status === "published" ? "success" : entry.status === "draft" ? "warning" : "neutral"}
                    label={entry.status}
                  />
                </td>
                <td className="px-4 py-4 text-sm text-slate-600">{entry.version}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AdminShell>
  );
}
