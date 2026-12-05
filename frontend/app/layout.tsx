import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";
import { SearchProvider } from "../components/SearchContext";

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
    "Kolapata Pay — fictional payments platform. Live incidents, service health, and AI incident commander demo.",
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
        <SearchProvider>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8 sm:px-8">
              {children}
            </main>
          </div>
        </div>
        </SearchProvider>
      </body>
    </html>
  );
}
