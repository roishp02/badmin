import Link from "next/link";
import { signOut } from "@/auth";
import { getCurrentAdmin } from "@/lib/auth-helpers";
import { Trophy, LogOut, LogIn, Shield } from "lucide-react";

export async function Navbar() {
  const admin = await getCurrentAdmin();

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
              Admin Matchmaker A–F
            </span>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {admin ? (
            <>
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 sm:px-3">
                <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="max-w-[90px] truncate min-[380px]:max-w-[140px]">
                  {admin.name ?? admin.email}
                </span>
              </div>

              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button
                  type="submit"
                  title="Keluar"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>Masuk Admin</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
