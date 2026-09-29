import Link from "next/link";

import { AdminShell } from "@/components/admin/admin-shell";
import { SchemaBuilderPreview } from "@/components/admin/schema-builder-preview";
import { listContentTypes } from "@/lib/cms/store";

export default function ContentTypesPage() {
  const contentTypes = listContentTypes();

  return (
    <AdminShell title="Content-Type Builder" eyebrow="Schema Design">
      <section className="rounded-[2rem] border border-slate-200 bg-white/85 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-slate-950">Registered models</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Admin-defined content types feed the generated REST API and dynamic editor forms.
            </p>
          </div>
          <Link href="/admin/content-types/new" className="rounded-2xl bg-orange-500 px-5 py-3 font-semibold text-white">
            Create content type
          </Link>
        </div>
      </section>

      <div className="space-y-6">
        {contentTypes.map((contentType) => (
          <SchemaBuilderPreview key={contentType.id} contentType={contentType} />
        ))}
      </div>
    </AdminShell>
  );
}
