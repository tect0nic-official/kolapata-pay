"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconActivity,
  IconCard,
  IconGrid,
  IconHelp,
  IconSend,
  IconSidebar,
} from "./Icons";

const GROUPS: Array<{
  label: string;
  items: Array<{ href: string; label: string; icon: typeof IconGrid; exact?: boolean }>;
}> = [
  {
    label: "Monitor",
    items: [{ href: "/dashboard", label: "Live dashboard", icon: IconActivity }],
  },
  {
    label: "Catalog",
    items: [{ href: "/payments", label: "Payments", icon: IconCard }],
  },
  {
    label: "Checkout",
    items: [{ href: "/pay", label: "New payment", icon: IconSend }],
  },
];

/** Left navigation. Client component only to highlight the active route. */
export default function Sidebar() {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 md:flex">
      <div className="flex items-center justify-between">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm"
        >
          ৳
        </span>
        <span className="text-base font-semibold tracking-tight text-slate-900">
          Kolapata Pay
        </span>
      </Link>
      <button
        type="button"
        aria-label="Collapse sidebar"
        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-600"
      >
        <IconSidebar width={16} height={16} />
      </button>
      </div>

      <nav aria-label="Primary" className="mt-7 flex-1 space-y-6 overflow-y-auto">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {g.label}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href);
                const Icon = it.icon;
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={active ? "text-indigo-600" : "text-slate-400"} />
                    {it.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <a
        href="#help"
        className="mt-2 flex items-center gap-3 rounded-lg border-t border-slate-100 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      >
        <IconHelp className="text-slate-400" />
        Help
      </a>
    </aside>
  );
}
