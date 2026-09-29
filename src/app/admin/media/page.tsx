import { AdminShell } from "@/components/admin/admin-shell";
import { StatusBadge } from "@/components/shared/status-badge";
import { listMedia } from "@/lib/cms/store";

export default function MediaPage() {
  const media = listMedia();

  return (
    <AdminShell title="Media Library" eyebrow="Assets">
      <section className="grid gap-4 md:grid-cols-2">
        {media.data.map((asset) => (
          <article key={asset.id} className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-slate-950">{asset.originalName}</h2>
              <StatusBadge tone={asset.isPrivate ? "warning" : "success"} label={asset.isPrivate ? "Private" : "Public"} />
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {asset.mimeType} • {asset.sizeBytes} bytes • {asset.folder}
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-600">{asset.altText}</p>
          </article>
        ))}
      </section>
    </AdminShell>
  );
}
