import Link from "next/link";
import { ShuttlecockIcon } from "./ShuttlecockIcon";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 border-t border-[#334155] bg-[#1E293B]/70 text-[#94A3B8]">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          {/* Brand */}
          <div className="flex items-start gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#BEF264] text-[#0F172A] shadow-xs transition hover:bg-[#D9F99D]"
            >
              <ShuttlecockIcon className="h-5 w-5" />
            </Link>
            <div>
              <Link
                href="/"
                className="text-sm font-extrabold tracking-tight text-[#F8FAFC] hover:text-[#BEF264]"
              >
                Badmin Mabar
              </Link>
              <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-[#94A3B8]">
                Sistem manajemen jadwal &amp; matchmaking ganda bulutangkis seimbang untuk Kelas A hingga F.
              </p>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1 text-[#F8FAFC]">
              Kelas A – F
            </span>
            <span className="rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1 text-[#F8FAFC]">
              Rotasi Adil
            </span>
            <span className="rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1 text-[#F8FAFC]">
              Lapangan Dinamis
            </span>
            <span className="rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1 text-[#F8FAFC]">
              Ganti Pemain Cepat
            </span>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-5 flex flex-col items-start justify-between gap-2 border-t border-[#334155]/80 pt-4 text-[11px] text-[#94A3B8] sm:flex-row sm:items-center">
          <p>&copy; {year} Badmin Mabar. All rights reserved.</p>
          <div className="inline-flex items-center gap-1.5 text-[#94A3B8]">
            <span className="h-2 w-2 rounded-full bg-[#BEF264]" />
            <span>Matchmaker Ganda Aktif</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
