import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Declaration Studio — Manufacturing Declarations",
  description:
    "Dynamic web form that generates compliance-ready Manufacturing Declaration PDFs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-sky-600 font-bold text-white">
                D
              </span>
              <span className="font-semibold">Declaration Studio</span>
              <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                demo
              </span>
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/" className="text-slate-600 hover:text-slate-900">
                New declaration
              </Link>
              <Link href="/submissions" className="text-slate-600 hover:text-slate-900">
                Audit trail
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
          Hybrid Web Form → PDF Generator · Next.js + FastAPI + Playwright · MVP demo
        </footer>
      </body>
    </html>
  );
}
