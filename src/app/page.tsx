import Link from "next/link";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getCurrentAdmin } from "@/lib/auth-helpers";
import { CreateQuickSessionForm } from "@/components/CreateQuickSessionForm";
import { BadmintonCourtVisual } from "@/components/BadmintonCourtVisual";
import {
  Users,
  MapPin,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  SlidersHorizontal,
  CheckCircle2,
  UserPlus,
  Shuffle,
  LayoutGrid,
} from "lucide-react";

export const dynamic = "force-dynamic";

function LandingPage() {
  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-emerald-950 bg-gradient-to-b from-emerald-950 via-emerald-900 to-teal-950 text-white">
        <div className="bg-court-pattern pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top_right,_#34d399,_transparent_55%)]" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-24">
          <div className="min-w-0 lg:col-span-6 xl:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200 sm:px-3.5 sm:text-xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>Admin Matchmaker Ganda Bulutangkis • Kelas A–F</span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-white min-[380px]:text-4xl lg:text-5xl lg:leading-[1.12]">
              Input Nama &amp; Kelas A–F,{" "}
              <span className="text-emerald-300">Bagi Lapangan Otomatis Adil.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/85 sm:text-base">
              Dirancang simpel khusus untuk admin mabar bulutangkis. Cukup masukkan nama pemain dan kelasnya (A sampai F), atur jumlah lapangan, lalu biarkan algoritma membagi pertandingan ganda yang paling seimbang.
            </p>

            <div className="mt-7 flex flex-col gap-3 min-[400px]:flex-row min-[400px]:flex-wrap min-[400px]:items-center">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-emerald-950 shadow-lg transition hover:bg-emerald-50"
              >
                <span>Masuk Admin dengan Google</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#cara-kerja"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <span>Lihat Cara Kerja</span>
              </a>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-2.5 text-xs text-emerald-200/85 min-[440px]:grid-cols-2 sm:flex sm:flex-wrap sm:gap-5">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                6 Kelas Lengkap (A – F)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                Jumlah Lapangan Fleksibel
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                Rotasi Adil &amp; Waiting List
              </span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6 xl:col-span-5">
            <BadmintonCourtVisual />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Simpel, Cepat, Langsung Pakai di Pinggir Lapangan
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Pemain tidak perlu ribet daftar akun. Semua dikendalikan satu pintu oleh admin.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <UserPlus className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              1. Input Nama &amp; Kelas (A–F)
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Admin cukup ketik nama pemain dan pilih kelasnya dari A (tertinggi) hingga F (pemula), baik satu per satu maupun tempel massal sekaligus.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              2. Sesuaikan Jumlah Lapangan
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Atur berapa lapangan yang dipakai hari ini. Ada tambahan lapangan mendadak? Tambah 1 lapangan dan langsung isi tanpa mengganggu pertandingan berjalan.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              3. Matchmaking Ganda Seimbang
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Algoritma memasangkan 2v2 paling adil antar kelas, menjaga giliran main merata, menyediakan tukar manual, dan siap dibagikan ke grup WhatsApp.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default async function HomePage() {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return <LandingPage />;
  }

  const sessions = await db.query.mabarSessions.findMany({
    where: eq(mabarSessions.adminId, admin.id),
    orderBy: [desc(mabarSessions.createdAt)],
    with: {
      players: true,
      matches: true,
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">
      {/* Admin Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-900 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 p-5 text-white shadow-lg sm:p-8 lg:p-10">
        <div className="bg-court-pattern pointer-events-none absolute inset-0" />
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-100 backdrop-blur-xs sm:text-xs">
              <Shuffle className="h-3.5 w-3.5 text-amber-300" />
              <span>Panel Admin • Matchmaking Kelas A–F</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Halo, {admin.name ?? "Admin"}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/90">
              Buat sesi mabar baru atau buka sesi yang ada untuk memasukkan daftar pemain (Kelas A–F), mengatur jumlah lapangan, dan membagi jadwal ganda seimbang.
            </p>
          </div>

          <div className="shrink-0">
            <CreateQuickSessionForm />
          </div>
        </div>
      </section>

      {/* Sessions Grid */}
      <section className="mt-8 sm:mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Daftar Sesi Mabar Anda
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Klik sesi untuk mengelola pemain, lapangan, dan jadwal pertandingan.
            </p>
          </div>
          <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
            {sessions.length} Sesi
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-12">
            <LayoutGrid className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Belum ada sesi mabar
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Klik tombol <strong>&ldquo;Buat Sesi Mabar Baru&rdquo;</strong> di atas untuk mulai memasukkan pemain dan mengatur lapangan.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const checkedCount = s.players.filter((p) => p.checked).length;
              const ongoingCount = s.matches.filter(
                (m) => m.status === "ongoing"
              ).length;

              return (
                <Link
                  key={s.id}
                  href={`/sessions/${s.id}`}
                  className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          s.status === "ongoing"
                            ? "bg-amber-100 text-amber-800"
                            : s.status === "completed"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {s.status === "ongoing"
                          ? "Berlangsung"
                          : s.status === "completed"
                            ? "Selesai"
                            : "Persiapan"}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {s.courtCount} Lapangan
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-emerald-700">
                      {s.title}
                    </h3>

                    <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          {s.sessionDate.toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      {s.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{s.location}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <Users className="h-3.5 w-3.5 text-emerald-600" />
                      {checkedCount}/{s.players.length} Hadir
                      {ongoingCount > 0 && (
                        <span className="text-amber-700">
                          • {ongoingCount} Main
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      Kelola <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
