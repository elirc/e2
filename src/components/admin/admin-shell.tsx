import Link from "next/link";
import { type ReactNode } from "react";

const navItems = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/content-types", label: "Content Types" },
  { href: "/admin/content/article", label: "Entries" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/tokens", label: "API Tokens" },
  { href: "/admin/webhooks", label: "Webhooks" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(249,115,22,0.12),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(14,165,233,0.16),_transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)]">
      <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-slate-50 shadow-xl">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-xl font-black text-white">
              N
            </span>
            <span>
              <span className="block text-sm uppercase tracking-[0.24em] text-orange-200">Northstar</span>
              <span className="block text-lg font-semibold">Developer CMS</span>
            </span>
          </Link>

          <p className="mt-6 text-sm leading-6 text-slate-300">
            Role-aware admin surface for schema design, publishing workflow, media, and integrations.
          </p>

          <nav className="mt-8 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-2xl px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
            <p className="font-semibold text-white">Demo credentials</p>
            <p className="mt-2">admin@northstar.local</p>
            <p className="text-slate-400">demo-admin-123</p>
          </div>
        </aside>

        <main className="space-y-6">
          <header className="rounded-[2rem] border border-slate-200 bg-white/80 p-8 shadow-sm backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-600">{eyebrow}</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{title}</h1>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
