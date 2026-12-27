import { db } from "@/db";
import {
  mabarSessions,
  matches,
  matchPlayers,
  sessionPlayers,
  type PlayerClass,
} from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import {
  generateBalancedDoublesMatches,
  getClassScore,
  type MatchmakingPlayer,
} from "./matchmaking";

export async function generateMatchesForFreeCourts(
  sessionId: string,
  targetCourtCount?: number
) {
  return await db.transaction(async (tx) => {
    const session = await tx.query.mabarSessions.findFirst({
      where: eq(mabarSessions.id, sessionId),
    });

    if (!session) {
      throw new Error("SESSION_NOT_FOUND");
    }

    const effectiveCourts = targetCourtCount ?? session.courtCount;
    if (!effectiveCourts || effectiveCourts < 1) {
      throw new Error("COURT_COUNT_REQUIRED");
    }

    const players = await tx.query.sessionPlayers.findMany({
      where: eq(sessionPlayers.sessionId, sessionId),
      orderBy: [asc(sessionPlayers.createdAt)],
    });

    const existingMatches = await tx.query.matches.findMany({
      where: eq(matches.sessionId, sessionId),
      with: {
        players: {
          with: {
            player: true,
          },
        },
      },
      orderBy: [asc(matches.roundNumber), asc(matches.courtNumber)],
    });

    const occupiedCourts = new Set<number>();
    const currentlyPlayingIds = new Set<string>();
    let maxRound = 0;

    const matchesPlayedMap = new Map<string, number>();
    const lastPlayedRoundMap = new Map<string, number>();
    const partnerHistoryMap = new Map<string, Record<string, number>>();
    const opponentHistoryMap = new Map<string, Record<string, number>>();

    const bumpHistory = (
      map: Map<string, Record<string, number>>,
      a: string,
      b: string
    ) => {
      const rec = map.get(a) ?? {};
      rec[b] = (rec[b] ?? 0) + 1;
      map.set(a, rec);
    };

    for (const m of existingMatches) {
      if (m.roundNumber > maxRound) maxRound = m.roundNumber;
      if (m.status === "ongoing") {
        occupiedCourts.add(m.courtNumber);
      }

      const teamA = m.players.filter((p) => p.team === "A");
      const teamB = m.players.filter((p) => p.team === "B");

      for (const mp of m.players) {
        if (m.status === "ongoing") {
          currentlyPlayingIds.add(mp.playerId);
        }
        matchesPlayedMap.set(
          mp.playerId,
          (matchesPlayedMap.get(mp.playerId) ?? 0) + 1
        );
        const prevRound = lastPlayedRoundMap.get(mp.playerId) ?? 0;
        if (m.roundNumber > prevRound) {
          lastPlayedRoundMap.set(mp.playerId, m.roundNumber);
        }
      }

      if (teamA.length === 2) {
        bumpHistory(partnerHistoryMap, teamA[0].playerId, teamA[1].playerId);
        bumpHistory(partnerHistoryMap, teamA[1].playerId, teamA[0].playerId);
      }
      if (teamB.length === 2) {
        bumpHistory(partnerHistoryMap, teamB[0].playerId, teamB[1].playerId);
        bumpHistory(partnerHistoryMap, teamB[1].playerId, teamB[0].playerId);
      }

      for (const a of teamA) {
        for (const b of teamB) {
          bumpHistory(opponentHistoryMap, a.playerId, b.playerId);
          bumpHistory(opponentHistoryMap, b.playerId, a.playerId);
        }
      }
    }

    const freeCourts: number[] = [];
    for (let c = 1; c <= effectiveCourts; c++) {
      if (!occupiedCourts.has(c)) {
        freeCourts.push(c);
      }
    }

    if (freeCourts.length === 0) {
      return {
        createdMatches: [],
        waitingList: [],
        message: "Semua lapangan saat ini sedang digunakan.",
      };
    }

    const matchmakingPlayers: MatchmakingPlayer[] = players.map((p) => ({
      id: p.id,
      name: p.name,
      playerClass: p.playerClass as PlayerClass,
      checked: p.checked,
      matchesPlayed: matchesPlayedMap.get(p.id) ?? 0,
      lastPlayedRound: lastPlayedRoundMap.get(p.id) ?? null,
      partnerHistory: partnerHistoryMap.get(p.id) ?? {},
      opponentHistory: opponentHistoryMap.get(p.id) ?? {},
      isCurrentlyPlaying: currentlyPlayingIds.has(p.id),
      createdAtMs: p.createdAt.getTime(),
    }));

    const result = generateBalancedDoublesMatches(matchmakingPlayers, freeCourts);

    if (result.matches.length === 0) {
      return {
        createdMatches: [],
        waitingList: result.waitingList,
        message:
          "Pemain hadir yang tersedia kurang dari 4 orang untuk membentuk pertandingan ganda.",
      };
    }

    const nextRound =
      occupiedCourts.size === 0 ? maxRound + 1 : Math.max(1, maxRound);

    const createdMatches = [];

    for (const gm of result.matches) {
      const [insertedMatch] = await tx
        .insert(matches)
        .values({
          sessionId,
          roundNumber: nextRound,
          courtNumber: gm.courtNumber,
          status: "ongoing",
          scoreDiff: gm.scoreDiff,
        })
        .returning();

      await tx.insert(matchPlayers).values([
        { matchId: insertedMatch.id, playerId: gm.teamA[0].id, team: "A", slot: 1 },
        { matchId: insertedMatch.id, playerId: gm.teamA[1].id, team: "A", slot: 2 },
        { matchId: insertedMatch.id, playerId: gm.teamB[0].id, team: "B", slot: 1 },
        { matchId: insertedMatch.id, playerId: gm.teamB[1].id, team: "B", slot: 2 },
      ]);

      createdMatches.push(insertedMatch);
    }

    if (session.status === "open") {
      await tx
        .update(mabarSessions)
        .set({ status: "ongoing", updatedAt: new Date() })
        .where(eq(mabarSessions.id, sessionId));
    }

    return {
      createdMatches,
      waitingList: result.waitingList,
      message: `${createdMatches.length} pertandingan baru berhasil dijadwalkan.`,
    };
  });
}

export function computeMatchScoreDiff(
  players: Array<{ team: "A" | "B"; playerClass: PlayerClass }>
): number {
  const sumA = players
    .filter((p) => p.team === "A")
    .reduce((acc, p) => acc + getClassScore(p.playerClass), 0);
  const sumB = players
    .filter((p) => p.team === "B")
    .reduce((acc, p) => acc + getClassScore(p.playerClass), 0);
  return Math.abs(sumA - sumB);
}
