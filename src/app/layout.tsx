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
      <body className="min-h-full flex flex-col bg-[#0F172A] text-[#F8FAFC]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#334155] bg-[#1E293B]/60 py-5 text-center text-xs text-[#94A3B8]">
          <div className="mx-auto max-w-6xl px-4">
            Badmin Mabar &bull; Matchmaker Ganda Bulutangkis Seimbang (Kelas A–F)
          </div>
        </footer>
      </body>
    </html>
  );
}
