import Link from "next/link";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { desc } from "drizzle-orm";
import { CreateQuickSessionForm } from "@/components/CreateQuickSessionForm";
import { DeleteSessionButton } from "@/components/DeleteSessionButton";
import {
  Users,
  MapPin,
  ArrowRight,
  Clock,
  LayoutGrid,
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
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Compact Header Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-emerald-950 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-5 py-5 text-white shadow-sm sm:px-7 sm:py-6">
        <div className="bg-court-pattern pointer-events-none absolute inset-0" />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Panel Admin Mabar Ganda{" "}
              <span className="text-emerald-300">(Kelas A–F)</span>
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85 sm:text-sm">
              Input nama &amp; kelas A–F, atur jumlah lapangan fleksibel, ganti pemain pulang awal, dan bagi jadwal adil otomatis.
            </p>
          </div>
          <div className="shrink-0">
            <CreateQuickSessionForm />
          </div>
        </div>
      </section>

      {/* Sessions List */}
      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            Daftar Sesi Mabar
          </h2>
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {sessions.length} Sesi
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <LayoutGrid className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              Belum ada sesi mabar
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Klik <strong>&ldquo;Buat Sesi Mabar Baru&rdquo;</strong> di atas untuk langsung mulai.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const checkedCount = s.players.filter((p) => p.checked).length;
              const ongoingCount = s.matches.filter(
                (m) => m.status === "ongoing"
              ).length;

              return (
                <div
                  key={s.id}
                  className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-400 hover:shadow-md"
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

                    <h3 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-emerald-700">
                      {s.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        {s.sessionDate.toLocaleDateString("id-ID", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      {s.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{s.location}</span>
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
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
