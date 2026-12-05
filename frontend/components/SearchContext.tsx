"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

interface SearchState {
  query: string;
  setQuery: (q: string) => void;
}

const Ctx = createContext<SearchState>({ query: "", setQuery: () => {} });

/** Shared global search text — the top bar writes it, the incidents table filters by it. */
export function SearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("");
  const value = useMemo(() => ({ query, setQuery }), [query]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSearch = () => useContext(Ctx);
