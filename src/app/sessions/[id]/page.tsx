import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  mabarSessions,
  matches,
  sessionPlayers,
  type PlayerClass,
} from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { sortPlayersByFairness, type MatchmakingPlayer } from "@/lib/matchmaking";
import {
  SessionManagerClient,
  type MatchDTO,
  type SessionPlayerDTO,
} from "@/components/SessionManagerClient";
import { EditSessionModal } from "@/components/EditSessionModal";
import { DeleteSessionButton } from "@/components/DeleteSessionButton";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await db.query.mabarSessions.findFirst({
    where: eq(mabarSessions.id, id),
    with: {
      players: {
        orderBy: [asc(sessionPlayers.createdAt)],
      },
      matches: {
        with: {
          players: {
            with: { player: true },
          },
        },
        orderBy: [asc(matches.roundNumber), asc(matches.courtNumber)],
      },
    },
  });

  if (!session) {
    notFound();
  }

  const matchesPlayedMap = new Map<string, number>();
  const lastPlayedRoundMap = new Map<string, number>();
  const currentlyPlayingSet = new Set<string>();

  for (const m of session.matches) {
    for (const mp of m.players) {
      matchesPlayedMap.set(
        mp.playerId,
        (matchesPlayedMap.get(mp.playerId) ?? 0) + 1
      );
      const prev = lastPlayedRoundMap.get(mp.playerId) ?? 0;
      if (m.roundNumber > prev) lastPlayedRoundMap.set(mp.playerId, m.roundNumber);
      if (m.status === "ongoing") currentlyPlayingSet.add(mp.playerId);
    }
  }

  const playersDTO: SessionPlayerDTO[] = session.players.map((p) => ({
    id: p.id,
    name: p.name,
    playerClass: p.playerClass as PlayerClass,
    checked: p.checked,
    matchesPlayed: matchesPlayedMap.get(p.id) ?? 0,
    isCurrentlyPlaying: currentlyPlayingSet.has(p.id),
  }));

  const checkedAvailable: MatchmakingPlayer[] = session.players
    .filter((p) => p.checked && !currentlyPlayingSet.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      playerClass: p.playerClass as PlayerClass,
      checked: true,
      matchesPlayed: matchesPlayedMap.get(p.id) ?? 0,
      lastPlayedRound: lastPlayedRoundMap.get(p.id) ?? null,
      createdAtMs: p.createdAt.getTime(),
    }));

  const sortedWaiting: SessionPlayerDTO[] = sortPlayersByFairness(
    checkedAvailable
  ).map((wp) => ({
    id: wp.id,
    name: wp.name,
    playerClass: wp.playerClass,
    checked: true,
    matchesPlayed: wp.matchesPlayed,
    isCurrentlyPlaying: false,
  }));

  const matchesDTO: MatchDTO[] = session.matches.map((m) => ({
    id: m.id,
    roundNumber: m.roundNumber,
    courtNumber: m.courtNumber,
    status: m.status,
    scoreDiff: m.scoreDiff,
    teamAScore: m.teamAScore,
    teamBScore: m.teamBScore,
    teamA: m.players
      .filter((p) => p.team === "A")
      .sort((a, b) => a.slot - b.slot)
      .map((p) => ({
        playerId: p.playerId,
        name: p.player.name,
        playerClass: p.player.playerClass as PlayerClass,
        slot: p.slot,
      })),
    teamB: m.players
      .filter((p) => p.team === "B")
      .sort((a, b) => a.slot - b.slot)
      .map((p) => ({
        playerId: p.playerId,
        name: p.player.name,
        playerClass: p.player.playerClass as PlayerClass,
        slot: p.slot,
      })),
  }));

  const sessionDateLabel = session.sessionDate.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
      {/* Compact Session Header with Sporty Visual Accent */}
      <div className="mb-4 overflow-hidden rounded-2xl border border-[#334155] bg-[#1E293B] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              title="Kembali ke Daftar Sesi"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-[#0F172A] text-[#94A3B8] transition hover:border-[#BEF264]/60 hover:text-[#BEF264]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-badminton.jpg"
              alt="Sesi mabar bulutangkis"
              className="hidden h-11 w-16 shrink-0 rounded-xl border border-[#334155] object-cover sm:block"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-[#F8FAFC] sm:text-xl">
                  {session.title}
                </h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    session.status === "ongoing"
                      ? "bg-amber-500/20 text-amber-300"
                      : session.status === "completed"
                        ? "bg-[#334155] text-[#94A3B8]"
                        : "bg-[#BEF264]/15 text-[#BEF264]"
                  }`}
                >
                  {session.status === "ongoing"
                    ? "Sedang Main"
                    : session.status === "completed"
                      ? "Selesai"
                      : "Siap Mulai"}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#94A3B8] sm:text-xs">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {sessionDateLabel}
                </span>
                {session.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {session.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex w-full items-center justify-end gap-1.5 border-t border-[#334155]/60 pt-2.5 sm:w-auto sm:border-t-0 sm:pt-0">
            <EditSessionModal
              sessionId={session.id}
              initialTitle={session.title}
              initialLocation={session.location}
              initialCourtCount={session.courtCount}
              initialStatus={session.status}
            />
            <DeleteSessionButton
              sessionId={session.id}
              sessionTitle={session.title}
              variant="header"
              redirectToHome
            />
          </div>
        </div>
      </div>

      <SessionManagerClient
        sessionId={session.id}
        sessionTitle={session.title}
        location={session.location}
        sessionDateLabel={sessionDateLabel}
        initialCourtCount={session.courtCount}
        players={playersDTO}
        matches={matchesDTO}
        waitingList={sortedWaiting}
      />
    </div>
  );
}
