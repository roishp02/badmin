import Link from "next/link";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { desc } from "drizzle-orm";
import { CreateQuickSessionForm } from "@/components/CreateQuickSessionForm";
import { BadmintonCourtVisual } from "@/components/BadmintonCourtVisual";
import { DeleteSessionButton } from "@/components/DeleteSessionButton";
import {
  Users,
  MapPin,
  ArrowRight,
  Clock,
  Shuffle,
  LayoutGrid,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sessions = await db.query.mabarSessions.findMany({
    orderBy: [desc(mabarSessions.createdAt)],
    with: {
      players: true,
      matches: true,
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">
      {/* Compact Hero with Court Visual */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-950 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 p-5 text-white shadow-lg sm:p-8 lg:p-10">
        <div className="bg-court-pattern pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top_right,_#34d399,_transparent_55%)]" />

        <div className="relative z-10 grid items-center gap-7 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200 sm:text-xs">
              <Shuffle className="h-3.5 w-3.5 text-amber-300" />
              <span>Matchmaker Ganda Bulutangkis • Kelas A–F</span>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white min-[380px]:text-3xl lg:text-4xl lg:leading-[1.15]">
              Input Nama &amp; Kelas A–F,{" "}
              <span className="text-emerald-300">Bagi Lapangan Otomatis Adil.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-emerald-100/90">
              Langsung pakai tanpa login. Masukkan nama pemain dan kelasnya (A sampai F), atur jumlah lapangan fleksibel, ganti pemain yang pulang duluan kapan saja, dan bagikan jadwal ke grup WhatsApp.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CreateQuickSessionForm />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-200/85">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Kelas A – F Seimbang
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Ganti Pemain Pulang Awal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Lapangan Fleksibel
              </span>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <BadmintonCourtVisual />
          </div>
        </div>
      </section>

      {/* Sessions List */}
      <section className="mt-8 sm:mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Daftar Sesi Mabar
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Pilih sesi untuk mengelola pemain, jumlah lapangan, dan jadwal ganda.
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
              Klik tombol <strong>&ldquo;Buat Sesi Mabar Baru&rdquo;</strong> di atas untuk langsung mulai.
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
                <div
                  key={s.id}
                  className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
                >
                  <Link href={`/sessions/${s.id}`} className="block flex-1">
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
                  </Link>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <Users className="h-3.5 w-3.5 text-emerald-600" />
                      {checkedCount}/{s.players.length} Hadir
                      {ongoingCount > 0 && (
                        <span className="text-amber-700">
                          • {ongoingCount} Main
                        </span>
                      )}
                    </span>

                    <div className="flex items-center gap-2">
                      <DeleteSessionButton
                        sessionId={s.id}
                        sessionTitle={s.title}
                        variant="card"
                      />
                      <Link
                        href={`/sessions/${s.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        Kelola <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
