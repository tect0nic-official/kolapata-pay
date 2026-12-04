import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ModeToggle from "../components/ModeToggle";
import Sidebar from "../components/Sidebar";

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

/** Root layout — <html>/<body> plus the dashboard shell: sidebar left,
 *  top bar + page content right. */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-slate-50 text-slate-900 antialiased`}
      >
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/80 px-4 py-3 backdrop-blur sm:px-8">
              <a href="/dashboard" className="flex items-center gap-2 md:hidden">
                <span
                  aria-hidden
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white"
                >
                  ৳
                </span>
                <span className="font-semibold tracking-tight">Kolapata Pay</span>
              </a>
              <span className="hidden text-sm text-slate-500 md:block">
                Kolapata Pay
                <span className="mx-2 text-slate-300">/</span>
                Admin
              </span>
              <div className="flex items-center gap-2">
                <ModeToggle />
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  DEMO · FICTIONAL
                </span>
              </div>
            </header>
            <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8 sm:px-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
