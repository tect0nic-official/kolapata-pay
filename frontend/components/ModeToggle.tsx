"use client";

import { useEffect, useState } from "react";
import { isMockMode, setMode } from "../lib/api";

/** One-click Live / Mock toggle (header, every page).
 *  Click switches the mode and reloads the page in the new mode —
 *  no env change, no rebuild, no restart. The choice is stored in
 *  localStorage ("kolapata-pay-mode") and survives reloads; deleting
 *  it falls back to the NEXT_PUBLIC_USE_MOCK env default.
 *  Renders nothing until mounted, so there is no hydration mismatch. */
export default function ModeToggle() {
  const [mock, setMock] = useState<boolean | null>(null);

  useEffect(() => {
    setMock(isMockMode());
  }, []);

  if (mock === null) return null;

  if (mock) {
    return (
      <button
        type="button"
        onClick={() => {
          setMode("live");
          window.location.reload();
        }}
        title="Click to switch to LIVE API"
        className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20 hover:bg-amber-100"
      >
        MOCK MODE · Click for LIVE
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setMode("mock");
        window.location.reload();
      }}
      title="Click to switch to MOCK MODE"
      className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 hover:bg-emerald-100"
    >
      LIVE API · Click for MOCK
    </button>
  );
}
