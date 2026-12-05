"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconActivity,
  IconCard,
  IconChevronLeft,
  IconDots,
  IconGrid,
  IconHeart,
  IconPlus,
  IconSettings,
} from "./Icons";

type Item = {
  href?: string;
  label: string;
  icon: typeof IconGrid;
  badge?: string;
  disabled?: boolean;
  trailing?: "dots" | "plus";
};

const GROUPS: Array<{ label: string; items: Item[] }> = [
  {
    label: "Monitor",
    items: [{ href: "/dashboard", label: "Live dashboard", icon: IconActivity, trailing: "dots" }],
  },
  {
    label: "Catalog",
    items: [{ href: "/payments", label: "Incidents", icon: IconCard, trailing: "plus" }],
  },
  {
    label: "Performance",
    items: [
      { label: "Service health", icon: IconHeart, badge: "NEW", disabled: true },
      { label: "Error budgets", icon: IconGrid, disabled: true },
    ],
  },
];

/** Left navigation (Sellora style). Client component only to highlight the active route. */
export default function Sidebar() {
  const pathname = usePathname() ?? "";
  const isActive = (href?: string) =>
    !!href && (pathname === href || pathname.startsWith(href + "/"));

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-4 md:flex">
      <div className="flex items-center justify-between px-2">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-base font-bold text-white"
          >
            ৳
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-slate-900">Kolapata Pay</span>
        </Link>
        <button
          type="button"
          aria-label="Collapse sidebar"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-50 hover:text-slate-600"
        >
          <IconChevronLeft width={16} height={16} />
        </button>
      </div>

      <nav aria-label="Primary" className="mt-6 flex-1 space-y-5 overflow-y-auto">
        {GROUPS.map((g) => (
          <div key={g.label}>
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g.label}</p>
            <div className="mt-1.5 space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href);
                const Icon = it.icon;
                const cls = `group flex items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-slate-100 text-slate-900"
                    : it.disabled
                      ? "cursor-not-allowed text-slate-400"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`;
                const inner = (
                  <>
                    <Icon width={16} height={16} className={active ? "text-orange-500" : "text-slate-400"} />
                    <span className="flex-1 truncate">{it.label}</span>
                    {it.badge && (
                      <span className="rounded-full bg-orange-100 px-1.5 py-px text-[9px] font-bold text-orange-700">
                        {it.badge}
                      </span>
                    )}
                    {it.trailing === "dots" && (
                      <IconDots width={14} height={14} className="text-slate-300 opacity-0 group-hover:opacity-100" />
                    )}
                    {it.trailing === "plus" && (
                      <IconPlus width={14} height={14} className="text-slate-300 opacity-0 group-hover:opacity-100" />
                    )}
                  </>
                );
                return it.href && !it.disabled ? (
                  <Link key={it.label} href={it.href} aria-current={active ? "page" : undefined} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <span key={it.label} aria-disabled="true" className={cls}>
                    {inner}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <a
        href="#settings"
        className="mt-2 flex items-center gap-2.5 rounded-md border-t border-slate-100 px-3 py-2.5 text-[13px] font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      >
        <IconSettings width={16} height={16} className="text-slate-400" />
        Settings
      </a>
    </aside>
  );
}
