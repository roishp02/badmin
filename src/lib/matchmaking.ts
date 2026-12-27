import type { PlayerClass } from "@/db/schema";

/**
 * Pemetaan bobot internal untuk Kelas A (tertinggi) sampai Kelas F (pemula).
 * Digunakan oleh algoritma matchmaking ganda agar selisih kekuatan tim sekecil mungkin.
 */
export const CLASS_SCORE_MAP: Record<PlayerClass, number> = {
  A: 6,
  B: 5,
  C: 4,
  D: 3,
  E: 2,
  F: 1,
};

export interface MatchmakingPlayer {
  id: string;
  name: string;
  playerClass: PlayerClass;
  checked: boolean;
  matchesPlayed: number;
  lastPlayedRound: number | null;
  /** Map of otherPlayerId -> count of times partnered together */
  partnerHistory?: Record<string, number>;
  /** Map of otherPlayerId -> count of times played as opponents */
  opponentHistory?: Record<string, number>;
  /** True if player is currently in an ongoing match on another court */
  isCurrentlyPlaying?: boolean;
  /** Optional creation timestamp for deterministic tie-breaking */
  createdAtMs?: number;
}

export interface GeneratedMatch {
  courtNumber: number;
  teamA: [MatchmakingPlayer, MatchmakingPlayer];
  teamB: [MatchmakingPlayer, MatchmakingPlayer];
  teamAScore: number;
  teamBScore: number;
  scoreDiff: number;
}

export interface MatchmakingResult {
  matches: GeneratedMatch[];
  waitingList: MatchmakingPlayer[];
  excludedUncheckedCount: number;
  excludedBusyCount: number;
}

interface TeamSplitCandidate {
  teamA: [MatchmakingPlayer, MatchmakingPlayer];
  teamB: [MatchmakingPlayer, MatchmakingPlayer];
  teamAScore: number;
  teamBScore: number;
  scoreDiff: number;
  cost: number;
}

export function getClassScore(playerClass: PlayerClass): number {
  return CLASS_SCORE_MAP[playerClass];
}

/**
 * Computes the cost of a specific 2v2 pairing.
 * Lower cost = better balance + narrower class spread + fewer repeat partners/opponents.
 */
function evaluatePairingCost(
  a1: MatchmakingPlayer,
  a2: MatchmakingPlayer,
  b1: MatchmakingPlayer,
  b2: MatchmakingPlayer
): TeamSplitCandidate {
  const sA1 = getClassScore(a1.playerClass);
  const sA2 = getClassScore(a2.playerClass);
  const sB1 = getClassScore(b1.playerClass);
  const sB2 = getClassScore(b2.playerClass);

  const teamAScore = sA1 + sA2;
  const teamBScore = sB1 + sB2;
  const scoreDiff = Math.abs(teamAScore - teamBScore);

  // Also slightly prefer grouping closer skill tiers together when scoreDiff is equal
  // e.g. A+B vs A+B is preferred over A+F vs C+D when multiple courts exist
  const scores = [sA1, sA2, sB1, sB2];
  const classSpread = Math.max(...scores) - Math.min(...scores);

  const repeatPartners =
    (a1.partnerHistory?.[a2.id] ?? 0) + (b1.partnerHistory?.[b2.id] ?? 0);

  const repeatOpponents =
    (a1.opponentHistory?.[b1.id] ?? 0) +
    (a1.opponentHistory?.[b2.id] ?? 0) +
    (a2.opponentHistory?.[b1.id] ?? 0) +
    (a2.opponentHistory?.[b2.id] ?? 0);

  // Heavily penalize scoreDiff, with extra cliff penalty for extreme mismatches (>= 3)
  const extremePenalty = scoreDiff >= 3 ? 5000 : 0;
  const cost =
    scoreDiff * 1000 +
    extremePenalty +
    repeatPartners * 60 +
    repeatOpponents * 20 +
    classSpread * 5;

  return {
    teamA: [a1, a2],
    teamB: [b1, b2],
    teamAScore,
    teamBScore,
    scoreDiff,
    cost,
  };
}

/**
 * Given 4 players, finds the best of the 3 possible doubles team splits:
 * (0,1) vs (2,3), (0,2) vs (1,3), (0,3) vs (1,2).
 */
export function findBestSplitForFour(
  four: [MatchmakingPlayer, MatchmakingPlayer, MatchmakingPlayer, MatchmakingPlayer]
): TeamSplitCandidate {
  const [p0, p1, p2, p3] = four;
  const candidates = [
    evaluatePairingCost(p0, p1, p2, p3),
    evaluatePairingCost(p0, p2, p1, p3),
    evaluatePairingCost(p0, p3, p1, p2),
  ];

  candidates.sort((a, b) => a.cost - b.cost);
  return candidates[0];
}

/**
 * Sorts players by fairness:
 * 1. Fewer matchesPlayed first
 * 2. Earlier lastPlayedRound (null = never played = highest priority)
 * 3. Earlier added time
 * 4. Deterministic ID fallback
 */
export function sortPlayersByFairness(
  players: MatchmakingPlayer[]
): MatchmakingPlayer[] {
  return [...players].sort((a, b) => {
    if (a.matchesPlayed !== b.matchesPlayed) {
      return a.matchesPlayed - b.matchesPlayed;
    }
    const roundA = a.lastPlayedRound ?? -1;
    const roundB = b.lastPlayedRound ?? -1;
    if (roundA !== roundB) {
      return roundA - roundB;
    }
    const timeA = a.createdAtMs ?? 0;
    const timeB = b.createdAtMs ?? 0;
    if (timeA !== timeB) {
      return timeA - timeB;
    }
    return a.id.localeCompare(b.id);
  });
}

function solveExactPartition(
  pool: MatchmakingPlayer[],
  courtsNeeded: number
): TeamSplitCandidate[] {
  if (courtsNeeded === 0 || pool.length < 4) {
    return [];
  }

  if (courtsNeeded === 1) {
    return [findBestSplitForFour([pool[0], pool[1], pool[2], pool[3]])];
  }

  let bestTotalCost = Infinity;
  let bestMatches: TeamSplitCandidate[] = [];

  const first = pool[0];
  const n = pool.length;

  for (let i = 1; i < n - 2; i++) {
    for (let j = i + 1; j < n - 1; j++) {
      for (let k = j + 1; k < n; k++) {
        const group: [
          MatchmakingPlayer,
          MatchmakingPlayer,
          MatchmakingPlayer,
          MatchmakingPlayer,
        ] = [first, pool[i], pool[j], pool[k]];
        const match = findBestSplitForFour(group);

        if (match.cost >= bestTotalCost) continue;

        const remaining = pool.filter(
          (_, idx) => idx !== 0 && idx !== i && idx !== j && idx !== k
        );
        const subMatches = solveExactPartition(remaining, courtsNeeded - 1);
        const totalCost =
          match.cost + subMatches.reduce((acc, m) => acc + m.cost, 0);

        if (totalCost < bestTotalCost) {
          bestTotalCost = totalCost;
          bestMatches = [match, ...subMatches];
        }
      }
    }
  }

  return bestMatches;
}

function solveGreedyPartition(
  pool: MatchmakingPlayer[],
  courtsNeeded: number
): TeamSplitCandidate[] {
  const remaining = [...pool];
  const result: TeamSplitCandidate[] = [];

  for (let c = 0; c < courtsNeeded; c++) {
    if (remaining.length < 4) break;

    if (remaining.length <= 12) {
      const exactRest = solveExactPartition(remaining, courtsNeeded - c);
      result.push(...exactRest);
      break;
    }

    const anchor = remaining[0];
    const searchLimit = Math.min(remaining.length, 16);
    let bestMatch: TeamSplitCandidate | null = null;
    let bestIndices: [number, number, number] = [1, 2, 3];

    for (let i = 1; i < searchLimit - 2; i++) {
      for (let j = i + 1; j < searchLimit - 1; j++) {
        for (let k = j + 1; k < searchLimit; k++) {
          const candidate = findBestSplitForFour([
            anchor,
            remaining[i],
            remaining[j],
            remaining[k],
          ]);
          if (!bestMatch || candidate.cost < bestMatch.cost) {
            bestMatch = candidate;
            bestIndices = [i, j, k];
          }
          if (bestMatch.cost === 0) break;
        }
        if (bestMatch?.cost === 0) break;
      }
      if (bestMatch?.cost === 0) break;
    }

    if (bestMatch) {
      result.push(bestMatch);
      const removeSet = new Set([0, ...bestIndices]);
      const nextRemaining = remaining.filter((_, idx) => !removeSet.has(idx));
      remaining.length = 0;
      remaining.push(...nextRemaining);
    }
  }

  return result;
}

/**
 * Pure function untuk matchmaking ganda seimbang (Kelas A–F).
 *
 * Aturan:
 * 1. Hanya memproses pemain dengan `checked === true` dan tidak sedang bertanding.
 * 2. Memprioritaskan keadilan giliran (jumlah main paling sedikit & menunggu paling lama).
 * 3. Meminimalkan selisih kekuatan tim: abs((P1 + P2) - (P3 + P4)) dengan bobot A=6..F=1.
 * 4. Menghindari pasangan/lawan berulang dan ketimpangan ekstrem.
 * 5. Sisa pemain ditempatkan ke `waitingList`.
 */
export function generateBalancedDoublesMatches(
  players: MatchmakingPlayer[],
  courtNumbers: number[]
): MatchmakingResult {
  const checkedPlayers = players.filter((p) => p.checked);
  const excludedUncheckedCount = players.length - checkedPlayers.length;

  const availablePlayers = checkedPlayers.filter((p) => !p.isCurrentlyPlaying);
  const excludedBusyCount = checkedPlayers.length - availablePlayers.length;

  const sortedAvailable = sortPlayersByFairness(availablePlayers);
  const uniqueCourts = Array.from(new Set(courtNumbers))
    .filter((c) => Number.isInteger(c) && c >= 1)
    .sort((a, b) => a - b);

  const maxMatchesPossible = Math.floor(sortedAvailable.length / 4);
  const courtsToFill = uniqueCourts.slice(0, maxMatchesPossible);

  if (courtsToFill.length === 0) {
    return {
      matches: [],
      waitingList: sortedAvailable,
      excludedUncheckedCount,
      excludedBusyCount,
    };
  }

  const activePlayerCount = courtsToFill.length * 4;
  const activePool = sortedAvailable.slice(0, activePlayerCount);
  const waitingList = sortedAvailable.slice(activePlayerCount);

  const rawMatches =
    courtsToFill.length <= 3
      ? solveExactPartition(activePool, courtsToFill.length)
      : solveGreedyPartition(activePool, courtsToFill.length);

  const matches: GeneratedMatch[] = rawMatches.map((m, idx) => ({
    courtNumber: courtsToFill[idx],
    teamA: m.teamA,
    teamB: m.teamB,
    teamAScore: m.teamAScore,
    teamBScore: m.teamBScore,
    scoreDiff: m.scoreDiff,
  }));

  return {
    matches,
    waitingList,
    excludedUncheckedCount,
    excludedBusyCount,
  };
}
