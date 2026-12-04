import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kolapata Pay",
  description: "Fictional payment platform — live demo for the AI Builders Hackathon 2026",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const mockOn = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/dashboard" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-lg font-bold text-white">
                K
              </span>
              <span className="text-lg font-bold tracking-tight">Kolapata Pay</span>
              <span className="hidden text-xs text-gray-400 sm:inline">
                fictional payments · live demo
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link href="/dashboard" className="rounded-md px-3 py-2 hover:bg-gray-100">
                Dashboard
              </Link>
              <Link href="/pay" className="rounded-md px-3 py-2 hover:bg-gray-100">
                Pay
              </Link>
              <Link href="/payments" className="rounded-md px-3 py-2 hover:bg-gray-100">
                Payments
              </Link>
              {mockOn ? (
                <span
                  className="ml-2 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800"
                  title="In-memory mock backend — no real gateway. Set NEXT_PUBLIC_USE_MOCK=false for the real backend."
                >
                  MOCK MODE
                </span>
              ) : (
                <span className="ml-2 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                  LIVE API
                </span>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-6 text-center text-xs text-gray-400">
          Kolapata Pay is fictional — no real money moves. Built for the CHA-BAGAN OPS AI
          live demo.
        </footer>
      </body>
    </html>
  );
}
