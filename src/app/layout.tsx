import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Badmin Mabar — Matchmaker Ganda Bulutangkis (Kelas A–F)",
  description:
    "Panel admin simpel untuk mengelola pemain Kelas A–F, jumlah lapangan fleksibel, dan matchmaking ganda seimbang otomatis.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4">
            Badmin Mabar &bull; Sistem Matchmaking Ganda Bulutangkis Seimbang (Kelas A–F)
          </div>
        </footer>
      </body>
    </html>
  );
}
