import Link from "next/link";
import { Trophy, Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 text-slate-900 transition hover:opacity-90"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm sm:h-9 sm:w-9">
            <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-bold tracking-tight sm:text-base">
              Badmin Mabar
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 min-[360px]:block">
              Matchmaker Ganda • Kelas A–F
            </span>
          </div>
        </Link>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
          <span>Panel Admin</span>
        </span>
      </div>
    </header>
  );
}
