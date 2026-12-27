import Link from "next/link";
import { ShuttlecockIcon } from "./ShuttlecockIcon";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 text-slate-900 transition hover:opacity-90"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-lime-200 shadow-sm">
            <ShuttlecockIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold tracking-tight sm:text-base">
              Badmin Mabar
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 min-[360px]:block">
              Doubles Matchmaker • Kelas A–F
            </span>
          </div>
        </Link>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lime-300 bg-lime-100 px-3 py-1 text-xs font-bold text-emerald-900">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          <span>Mode Admin</span>
        </span>
      </div>
    </header>
  );
}
