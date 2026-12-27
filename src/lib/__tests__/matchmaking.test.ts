import { describe, it, expect } from "vitest";
import {
  generateBalancedDoublesMatches,
  getClassScore,
  type MatchmakingPlayer,
} from "../matchmaking";
import type { PlayerClass } from "@/db/schema";

function makePlayer(
  id: string,
  playerClass: PlayerClass,
  overrides: Partial<MatchmakingPlayer> = {}
): MatchmakingPlayer {
  return {
    id,
    name: `Player ${id}`,
    playerClass,
    checked: true,
    matchesPlayed: 0,
    lastPlayedRound: null,
    ...overrides,
  };
}

describe("Matchmaking Ganda Seimbang (Kelas A–F)", () => {
  it("memetakan bobot Kelas A sampai F dengan benar (A=6 ... F=1)", () => {
    expect(getClassScore("A")).toBe(6);
    expect(getClassScore("B")).toBe(5);
    expect(getClassScore("C")).toBe(4);
    expect(getClassScore("D")).toBe(3);
    expect(getClassScore("E")).toBe(2);
    expect(getClassScore("F")).toBe(1);
  });

  it("hanya memproses pemain yang checked = true", () => {
    const players = [
      makePlayer("1", "A", { checked: true }),
      makePlayer("2", "C", { checked: true }),
      makePlayer("3", "B", { checked: true }),
      makePlayer("4", "B", { checked: true }),
      makePlayer("5", "A", { checked: false }),
      makePlayer("6", "F", { checked: false }),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.excludedUncheckedCount).toBe(2);
    expect(result.matches).toHaveLength(1);
    expect(result.waitingList).toHaveLength(0);
    const allIds = result.matches.flatMap((m) => [
      ...m.teamA.map((p) => p.id),
      ...m.teamB.map((p) => p.id),
    ]);
    expect(allIds).not.toContain("5");
    expect(allIds).not.toContain("6");
  });

  it("menghasilkan selisih 0 untuk A + F (7) vs C + D (7)", () => {
    const players = [
      makePlayer("pA", "A"),
      makePlayer("pC", "C"),
      makePlayer("pD", "D"),
      makePlayer("pF", "F"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    const match = result.matches[0];
    expect(match.scoreDiff).toBe(0);
    expect(match.teamAScore).toBe(7);
    expect(match.teamBScore).toBe(7);
  });

  it("mengoptimalkan 2 lapangan (8 pemain campuran A–F) agar kedua lapangan seimbang", () => {
    const players = [
      makePlayer("p1", "A"),
      makePlayer("p2", "A"),
      makePlayer("p3", "B"),
      makePlayer("p4", "B"),
      makePlayer("p5", "E"),
      makePlayer("p6", "E"),
      makePlayer("p7", "F"),
      makePlayer("p8", "F"),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.matches).toHaveLength(2);
    expect(result.waitingList).toHaveLength(0);
    expect(result.matches[0].scoreDiff).toBe(0);
    expect(result.matches[1].scoreDiff).toBe(0);
  });

  it("menempatkan sisa pemain (tidak kelipatan 4) ke Waiting List", () => {
    const players = [
      makePlayer("1", "A"),
      makePlayer("2", "B"),
      makePlayer("3", "C"),
      makePlayer("4", "D"),
      makePlayer("5", "E"),
      makePlayer("6", "F"),
      makePlayer("7", "C"),
    ];

    const result = generateBalancedDoublesMatches(players, [1, 2]);
    expect(result.matches).toHaveLength(1);
    expect(result.waitingList).toHaveLength(3);
  });

  it("mengembalikan 0 pertandingan dan semua di waiting list jika pemain hadir < 4", () => {
    const players = [
      makePlayer("1", "A"),
      makePlayer("2", "C"),
      makePlayer("3", "F"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(0);
    expect(result.waitingList).toHaveLength(3);
  });

  it("memprioritaskan pemain dengan jumlah main paling sedikit & menunggu paling lama", () => {
    const players = [
      makePlayer("busy1", "A", { matchesPlayed: 2, lastPlayedRound: 2 }),
      makePlayer("busy2", "C", { matchesPlayed: 2, lastPlayedRound: 2 }),
      makePlayer("wait1", "A", { matchesPlayed: 1, lastPlayedRound: 1 }),
      makePlayer("wait2", "D", { matchesPlayed: 1, lastPlayedRound: 1 }),
      makePlayer("fresh1", "B", { matchesPlayed: 0, lastPlayedRound: null }),
      makePlayer("fresh2", "C", { matchesPlayed: 0, lastPlayedRound: null }),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].scoreDiff).toBe(0);

    const playingIds = new Set([
      ...result.matches[0].teamA.map((p) => p.id),
      ...result.matches[0].teamB.map((p) => p.id),
    ]);

    expect(playingIds.has("fresh1")).toBe(true);
    expect(playingIds.has("fresh2")).toBe(true);
    expect(playingIds.has("wait1")).toBe(true);
    expect(playingIds.has("wait2")).toBe(true);
    expect(result.waitingList.map((p) => p.id)).toEqual(["busy1", "busy2"]);
  });

  it("menghindari pasangan yang sama berulang kali ketika keseimbangan skor sama", () => {
    const players = [
      makePlayer("a", "C", { partnerHistory: { b: 3 } }),
      makePlayer("b", "C", { partnerHistory: { a: 3 } }),
      makePlayer("c", "C"),
      makePlayer("d", "C"),
    ];

    const result = generateBalancedDoublesMatches(players, [1]);
    expect(result.matches).toHaveLength(1);
    const match = result.matches[0];
    const teamAIds = match.teamA.map((p) => p.id).sort();
    const teamBIds = match.teamB.map((p) => p.id).sort();
    expect(teamAIds).not.toEqual(["a", "b"]);
    expect(teamBIds).not.toEqual(["a", "b"]);
  });

  it("mendukung penambahan lapangan dinamis tanpa mengganggu pemain yang sedang bertanding", () => {
    const players = [
      makePlayer("1", "A", { isCurrentlyPlaying: true }),
      makePlayer("2", "B", { isCurrentlyPlaying: true }),
      makePlayer("3", "A", { isCurrentlyPlaying: true }),
      makePlayer("4", "B", { isCurrentlyPlaying: true }),
      makePlayer("5", "B", { isCurrentlyPlaying: false }),
      makePlayer("6", "E", { isCurrentlyPlaying: false }),
      makePlayer("7", "C", { isCurrentlyPlaying: false }),
      makePlayer("8", "D", { isCurrentlyPlaying: false }),
      makePlayer("9", "F", { isCurrentlyPlaying: false }),
    ];

    const result = generateBalancedDoublesMatches(players, [3]);
    expect(result.excludedBusyCount).toBe(4);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].courtNumber).toBe(3);
    expect(result.matches[0].scoreDiff).toBe(0);
    expect(result.waitingList).toHaveLength(1);
    expect(result.waitingList[0].id).toBe("9");
  });

  it("menangani 4 lapangan (18 pemain campuran A–F) dengan cepat dan seimbang", () => {
    const classes: PlayerClass[] = ["A", "B", "C", "D", "E", "F"];
    const players: MatchmakingPlayer[] = Array.from({ length: 18 }, (_, i) =>
      makePlayer(`p${i + 1}`, classes[i % 6])
    );

    const result = generateBalancedDoublesMatches(players, [1, 2, 3, 4]);
    expect(result.matches).toHaveLength(4);
    expect(result.waitingList).toHaveLength(2);
    for (const m of result.matches) {
      expect(m.scoreDiff).toBeLessThanOrEqual(1);
    }
  });
});
