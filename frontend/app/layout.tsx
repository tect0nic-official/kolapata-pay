import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ModeToggle from "../components/ModeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kolapata Pay — Live Dashboard",
  description:
    "Kolapata Pay — fictional payments platform. Live metrics, payments, and load demo.",
};

/** Root layout — the only place the <html>/<body> shell lives.
 *  Sidebar nav + header come from the root page (page.tsx), so every
 *  route shares one shell: nav on the left, content on the right. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-gray-50 text-gray-900 antialiased`}
      >
        <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
            <a href="/" className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-lg font-bold text-white"
              >
                ৳
              </span>
              <span className="text-lg font-bold tracking-tight">
                Kolapata Pay
              </span>
            </a>
            <div className="flex items-center gap-2">
              <ModeToggle />
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                DEMO · FICTIONAL
              </span>
            </div>
          </div>
        </header>
        <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
          <nav
            aria-label="Primary"
            className="hidden w-48 shrink-0 flex-col gap-1 md:flex"
          >
            <a
              href="/dashboard"
              className="rounded-md bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800"
            >
              Live dashboard
            </a>
            <a
              href="/payments"
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Payments
            </a>
            <a
              href="/payments/new"
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              New payment
            </a>
            <a
              href="/settings"
              className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Settings
            </a>
          </nav>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
