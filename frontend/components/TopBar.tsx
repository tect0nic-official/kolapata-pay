"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useIncidents } from "../hooks/useIncidents";
import { IconBell, IconCaretDown, IconChat, IconSearch } from "./Icons";
import { useSearch } from "./SearchContext";

/** Sellora-style top bar: search (+ ⌘K), bell with review count, chat, user chip. */
export default function TopBar() {
  const { query, setQuery } = useSearch();
  const { incidents } = useIncidents();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const inputRef = useRef<HTMLInputElement>(null);

  const alerts = incidents.filter((i) => i.status === "NEEDS_REVIEW" || i.status === "ESCALATED").length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-8">
      <Link href="/dashboard" className="flex items-center gap-2 md:hidden">
        <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-sm font-bold text-white">
          ৳
        </span>
      </Link>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!pathname.startsWith("/payments")) router.push("/payments");
        }}
        className="relative w-full max-w-sm"
      >
        <IconSearch
          width={16}
          height={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search…"
          aria-label="Search incidents"
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-14 text-sm outline-none placeholder:text-slate-400 focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400">
          ⌘K
        </kbd>
      </form>

      <div className="flex items-center gap-1.5">
        <span className="mr-2 hidden rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-orange-700 lg:inline">
          DEMO · FICTIONAL
        </span>
        <Link
          href="/payments"
          aria-label={`${alerts} incidents need review`}
          className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        >
          <IconBell />
          {alerts > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
              {alerts}
            </span>
          )}
        </Link>
        <button type="button" aria-label="Messages" className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800">
          <IconChat />
        </button>
        <button type="button" className="ml-1 flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-50">
          <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-700">
            A
          </span>
          <span className="hidden text-sm font-medium text-slate-700 sm:inline">Admin</span>
          <IconCaretDown width={14} height={14} className="text-slate-400" />
        </button>
      </div>
    </header>
  );
}
