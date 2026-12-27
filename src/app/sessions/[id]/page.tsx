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
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Daftar Sesi</span>
      </Link>

      {/* Session Header */}
      <div className="mt-4 mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:mb-8 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
              session.status === "ongoing"
                ? "bg-amber-100 text-amber-800"
                : session.status === "completed"
                  ? "bg-slate-100 text-slate-600"
                  : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {session.status === "ongoing"
              ? "Sedang Berlangsung"
              : session.status === "completed"
                ? "Selesai"
                : "Persiapan"}
          </span>

          <div className="flex flex-wrap items-center gap-2">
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

        <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {session.title}
        </h1>

        <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-slate-600 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            {sessionDateLabel}
          </span>
          {session.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {session.location}
            </span>
          )}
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
