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
      {/* Pro Night-Court Hero Banner with Custom 3D Illustration */}
      <section className="relative overflow-hidden rounded-3xl border border-[#334155] bg-[#1E293B] p-4 text-[#F8FAFC] shadow-lg sm:p-6">
        <div className="grid items-center gap-4 md:grid-cols-12">
          <div className="order-2 min-w-0 text-center md:order-1 md:col-span-7 md:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#BEF264] px-3 py-0.5 text-[11px] font-extrabold tracking-wide text-[#0F172A]">
              <Users className="h-3.5 w-3.5" />
              MABAR GANDA SEIMBANG
            </span>
            <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-2xl">
              Siap Main Hari Ini? Atur Lapangan Tanpa Drama!
            </h1>
            <p className="mx-auto mt-1 max-w-xl text-xs text-[#94A3B8] sm:text-sm md:mx-0">
              Masukkan nama pemain &amp; kelasnya, atur jumlah lapangan fleksibel, ganti pemain pulang awal, dan bagi pasangan ganda secara adil.
            </p>
            <div className="mt-4 flex justify-center md:justify-start">
              <CreateQuickSessionForm />
            </div>
          </div>

          <div className="order-1 md:order-2 md:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A] shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-badminton.jpg"
                alt="Ilustrasi raket dan kok bulutangkis mabar ganda"
                className="h-36 w-full object-cover sm:h-44"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Compact Quick Stats Strip (Centered on mobile, row on tablet/desktop) */}
      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#334155] bg-[#1E293B] px-2.5 py-3 text-center sm:flex-row sm:gap-3 sm:px-4 sm:text-left">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#BEF264]/15 text-[#BEF264] sm:h-9 sm:w-9">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-[#94A3B8] sm:text-[11px]">
              Sesi Aktif
            </p>
            <p className="text-base font-extrabold text-[#F8FAFC] sm:text-lg">
              {sessions.length}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#334155] bg-[#1E293B] px-2.5 py-3 text-center sm:flex-row sm:gap-3 sm:px-4 sm:text-left">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 sm:h-9 sm:w-9">
            <Users className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-[#94A3B8] sm:text-[11px]">
              Pemain
            </p>
            <p className="text-base font-extrabold text-[#F8FAFC] sm:text-lg">
              {totalPlayers}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#334155] bg-[#1E293B] px-2.5 py-3 text-center sm:flex-row sm:gap-3 sm:px-4 sm:text-left">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 sm:h-9 sm:w-9">
            <ShuttlecockIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-[#94A3B8] sm:text-[11px]">
              Sedang Main
            </p>
            <p className="text-base font-extrabold text-[#F8FAFC] sm:text-lg">
              {totalOngoingCourts}{" "}
              <span className="text-xs font-semibold text-[#94A3B8]">Lap</span>
            </p>
          </div>
        </div>
      </div>

      {/* Sessions List */}
      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-[#F8FAFC] sm:text-lg">
            Daftar Sesi Mabar
          </h2>
          <span className="rounded-full border border-[#334155] bg-[#1E293B] px-2.5 py-0.5 text-xs font-semibold text-[#94A3B8]">
            {sessions.length} Sesi
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-[#334155] bg-[#1E293B]/70 p-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/empty-court.jpg"
              alt="Kok dan raket bulutangkis siap main"
              className="mx-auto h-24 w-24 rounded-2xl border border-[#334155] object-cover shadow-sm"
            />
            <p className="mt-3 text-base font-bold text-[#F8FAFC]">
              Belum ada jadwal mabar nih!
            </p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#94A3B8]">
              Yuk buat sesi mabar pertama, masukkan nama &amp; kelas pemain, lalu biarkan sistem membagi lapangan yang paling seru.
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
                    ? "border-t-[#334155]"
                    : "border-t-[#BEF264]";

              return (
                <div
                  key={s.id}
                  className={`group flex min-w-0 flex-col justify-between rounded-2xl border border-[#334155] border-t-4 ${accentBorder} bg-[#1E293B] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#BEF264]/60`}
                >
                  <Link href={`/sessions/${s.id}`} className="block flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          s.status === "ongoing"
                            ? "bg-amber-500/20 text-amber-300"
                            : s.status === "completed"
                              ? "bg-[#334155] text-[#94A3B8]"
                              : "bg-[#BEF264]/15 text-[#BEF264]"
                        }`}
                      >
                        {s.status === "ongoing"
                          ? "Sedang Main"
                          : s.status === "completed"
                            ? "Selesai"
                            : "Siap Mulai"}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#334155] bg-[#0F172A] px-2.5 py-0.5 text-xs font-bold text-[#F8FAFC]">
                        {s.courtCount} Lapangan
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-base font-extrabold text-[#F8FAFC] group-hover:text-[#BEF264]">
                      {s.title}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#94A3B8]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {s.sessionDate.toLocaleDateString("id-ID", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      {s.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{s.location}</span>
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#334155] pt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                      <Users className="h-3.5 w-3.5 text-[#BEF264]" />
                      {checkedCount}/{s.players.length} Hadir
                      {ongoingCount > 0 && (
                        <span className="text-amber-300">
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
                        className="inline-flex items-center gap-1 font-bold text-[#BEF264] hover:text-[#D9F99D]"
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
