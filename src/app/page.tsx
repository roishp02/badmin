import Link from "next/link";
import { db } from "@/db";
import { mabarSessions } from "@/db/schema";
import { desc } from "drizzle-orm";
import { CreateQuickSessionForm } from "@/components/CreateQuickSessionForm";
import { DeleteSessionButton } from "@/components/DeleteSessionButton";
import { ShuttlecockIcon } from "@/components/ShuttlecockIcon";
import {
  Users,
  MapPin,
  ArrowRight,
  Clock,
  CalendarDays,
  Zap,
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

  const totalPlayers = sessions.reduce((acc, s) => acc + s.players.length, 0);
  const totalOngoingCourts = sessions.reduce(
    (acc, s) => acc + s.matches.filter((m) => m.status === "ongoing").length,
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Fun Sporty Header Banner (Clean, no AI grid lines) */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-800 px-5 py-5 text-white shadow-md sm:px-7 sm:py-6">
        {/* Soft sporty decorative shuttlecock watermark */}
        <div className="pointer-events-none absolute -right-6 -bottom-8 text-emerald-700/45">
          <ShuttlecockIcon className="h-40 w-40 -rotate-12" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-300 px-3 py-0.5 text-[11px] font-extrabold tracking-wide text-emerald-950">
              <Zap className="h-3 w-3" />
              MABAR GANDA • KELAS A–F
            </span>
            <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              Siap Main Hari Ini? Atur Lapangan Tanpa Drama!
            </h1>
            <p className="mt-1 max-w-xl text-xs text-emerald-100/90 sm:text-sm">
              Masukkan nama pemain &amp; kelas A–F, sesuaikan jumlah lapangan, ganti pemain pulang awal, dan bagi pasangan ganda secara adil.
            </p>
          </div>
          <div className="shrink-0">
            <CreateQuickSessionForm />
          </div>
        </div>
      </section>

      {/* Compact Sporty Quick Stats Strip */}
      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-2xs">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Sesi Aktif</p>
            <p className="text-base font-extrabold text-slate-900 sm:text-lg">
              {sessions.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-2xs">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Users className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Pemain</p>
            <p className="text-base font-extrabold text-slate-900 sm:text-lg">
              {totalPlayers}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-2xs">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShuttlecockIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">Sedang Main</p>
            <p className="text-base font-extrabold text-slate-900 sm:text-lg">
              {totalOngoingCourts}{" "}
              <span className="text-xs font-semibold text-slate-500">Lap</span>
            </p>
          </div>
        </div>
      </div>

      {/* Sessions List */}
      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
            Daftar Sesi Mabar
          </h2>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
            <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-rose-700">A</span>
            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-700">B</span>
            <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-700">C</span>
            <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-indigo-700">D</span>
            <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-teal-700">E</span>
            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700">F</span>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-emerald-300 bg-white p-8 text-center shadow-2xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-100 text-emerald-700">
              <ShuttlecockIcon className="h-7 w-7" />
            </div>
            <p className="mt-3 text-base font-bold text-slate-900">
              Belum ada jadwal mabar nih!
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
              Yuk buat sesi mabar pertama, masukkan nama &amp; kelas pemain (A–F), lalu biarkan sistem membagi lapangan yang paling seru.
            </p>
            <div className="mt-4 inline-flex">
              <CreateQuickSessionForm />
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-3.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const checkedCount = s.players.filter((p) => p.checked).length;
              const ongoingCount = s.matches.filter(
                (m) => m.status === "ongoing"
              ).length;

              const accentBorder =
                s.status === "ongoing"
                  ? "border-t-amber-400"
                  : s.status === "completed"
                    ? "border-t-slate-300"
                    : "border-t-emerald-500";

              return (
                <div
                  key={s.id}
                  className={`group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 border-t-4 ${accentBorder} bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md`}
                >
                  <Link href={`/sessions/${s.id}`} className="block flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          s.status === "ongoing"
                            ? "bg-amber-100 text-amber-800"
                            : s.status === "completed"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {s.status === "ongoing"
                          ? "Sedang Main"
                          : s.status === "completed"
                            ? "Selesai"
                            : "Siap Mulai"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-lime-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                        {s.courtCount} Lapangan
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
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
                        className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800"
                      >
                        Buka <ArrowRight className="h-3.5 w-3.5" />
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
