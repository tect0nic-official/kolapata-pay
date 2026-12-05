"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CloseIcon, KolapataLogo, MenuIcon } from "./Icons";

const NAV = [
  { href: "/dashboard", label: "Live dashboard" },
  { href: "/dashboard/journey", label: "Payment Journey" },
  { href: "/payments", label: "Payments" },
  { href: "/incidents", label: "Incidents" },
  { href: "/status", label: "Status" },
  { href: "/architecture", label: "Architecture" },
] as const;

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="fixed left-4 top-4 z-50 rounded-lg border border-slate-200 bg-white p-2 text-slate-700 shadow-sm lg:hidden"
      >
        <MenuIcon />
      </button>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <KolapataLogo className="h-8 w-8" />
          <div>
            <p className="text-[15px] font-bold leading-tight tracking-tight text-slate-900">
              Kolapata Pay
            </p>
            <p className="text-[11px] leading-tight text-slate-500">
              Agentic SRE demo
            </p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="ml-auto rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <CloseIcon />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Environment
          </p>
          <p className="mt-1 text-sm font-medium text-slate-700">Demo</p>
        </div>
      </aside>
    </>
  );
}
