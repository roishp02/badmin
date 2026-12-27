"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PLAYER_CLASSES, type PlayerClass } from "@/db/schema";
import { SkillBadge } from "./SkillBadge";
import {
  CheckSquare,
  Square,
  Play,
  PlusCircle,
  ArrowLeftRight,
  CheckCircle2,
  UserPlus,
  Trash2,
  Clock,
  AlertCircle,
  Share2,
  Copy,
  Check,
  Award,
  ListPlus,
  Minus,
  Plus,
  RefreshCw,
  LogOut,
  X,
} from "lucide-react";

export interface SessionPlayerDTO {
  id: string;
  name: string;
  playerClass: PlayerClass;
  checked: boolean;
  matchesPlayed: number;
  isCurrentlyPlaying: boolean;
}

export interface MatchDTO {
  id: string;
  roundNumber: number;
  courtNumber: number;
  status: "ongoing" | "completed";
  scoreDiff: number;
  teamAScore: number | null;
  teamBScore: number | null;
  teamA: Array<{
    playerId: string;
    name: string;
    playerClass: PlayerClass;
    slot: number;
  }>;
  teamB: Array<{
    playerId: string;
    name: string;
    playerClass: PlayerClass;
    slot: number;
  }>;
}

export function SessionManagerClient({
  sessionId,
  sessionTitle,
  location,
  sessionDateLabel,
  initialCourtCount,
  players,
  matches,
  waitingList,
}: {
  sessionId: string;
  sessionTitle: string;
  location: string | null;
  sessionDateLabel: string;
  initialCourtCount: number;
  players: SessionPlayerDTO[];
  matches: MatchDTO[];
  waitingList: SessionPlayerDTO[];
}) {
  const router = useRouter();

  // Add single player state
  const [newName, setNewName] = useState("");
  const [newClass, setNewClass] = useState<PlayerClass>("C");

  // Bulk add state
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState("");

  // Court count state
  const [courtCount, setCourtCount] = useState<number>(initialCourtCount);

  // Action & feedback state
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Swap state
  const [swapMode, setSwapMode] = useState(false);
  const [swapFirstPlayerId, setSwapFirstPlayerId] = useState<string | null>(null);

  // Replace player (pulang duluan) modal state
  const [replaceTarget, setReplaceTarget] = useState<{
    matchId: string;
    courtNumber: number;
    team: "A" | "B";
    playerId: string;
    playerName: string;
    playerClass: PlayerClass;
  } | null>(null);
  const [replaceMarkLeft, setReplaceMarkLeft] = useState(true);
  const [replaceNewName, setReplaceNewName] = useState("");
  const [replaceNewClass, setReplaceNewClass] = useState<PlayerClass>("C");

  // Score inputs
  const [scores, setScores] = useState<
    Record<string, { a: string; b: string }>
  >({});
  const [copied, setCopied] = useState(false);

  const ongoingMatches = matches.filter((m) => m.status === "ongoing");
  const completedMatches = matches.filter((m) => m.status === "completed");
  const checkedCount = players.filter((p) => p.checked).length;

  // Leaderboard stats
  const statsMap = new Map<
    string,
    { name: string; playerClass: PlayerClass; played: number; wins: number; losses: number }
  >();
  for (const m of completedMatches) {
    const hasScore = m.teamAScore !== null && m.teamBScore !== null;
    const aWon = hasScore && (m.teamAScore as number) > (m.teamBScore as number);
    const bWon = hasScore && (m.teamBScore as number) > (m.teamAScore as number);

    for (const p of m.teamA) {
      const cur = statsMap.get(p.playerId) ?? {
        name: p.name,
        playerClass: p.playerClass,
        played: 0,
        wins: 0,
        losses: 0,
      };
      cur.played += 1;
      if (aWon) cur.wins += 1;
      if (bWon) cur.losses += 1;
      statsMap.set(p.playerId, cur);
    }
    for (const p of m.teamB) {
      const cur = statsMap.get(p.playerId) ?? {
        name: p.name,
        playerClass: p.playerClass,
        played: 0,
        wins: 0,
        losses: 0,
      };
      cur.played += 1;
      if (bWon) cur.wins += 1;
      if (aWon) cur.losses += 1;
      statsMap.set(p.playerId, cur);
    }
  }
  const leaderboard = Array.from(statsMap.entries())
    .map(([playerId, s]) => ({ playerId, ...s }))
    .sort((a, b) => b.wins - a.wins || a.losses - b.losses || b.played - a.played);

  async function runAction(
    key: string,
    url: string,
    options: RequestInit,
    successText?: string
  ) {
    setBusyAction(key);
    setFeedback(null);
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    setBusyAction(null);

    if (!res.ok) {
      setFeedback({
        type: "error",
        text: data.error ?? "Terjadi kesalahan saat memproses permintaan.",
      });
      return null;
    }

    if (successText || data.message) {
      setFeedback({
        type: "success",
        text: data.message ?? successText ?? "Berhasil diperbarui.",
      });
    }
    router.refresh();
    return data;
  }

  async function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    const data = await runAction(
      "add-player",
      `/api/sessions/${sessionId}/players`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          playerClass: newClass,
          checked: true,
        }),
      },
      `${trimmed} (Kelas ${newClass}) ditambahkan.`
    );

    if (data) {
      setNewName("");
    }
  }

  async function handleBulkAdd(e: React.FormEvent) {
    e.preventDefault();
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const parsedPlayers: Array<{ name: string; playerClass: PlayerClass }> = [];
    for (const line of lines) {
      // Accept formats: "Budi - A", "Budi, B", "Budi C"
      const match = line.match(/^(.+?)[\s,\-]+([A-Fa-f])$/);
      if (match) {
        parsedPlayers.push({
          name: match[1].trim(),
          playerClass: match[2].toUpperCase() as PlayerClass,
        });
      } else {
        parsedPlayers.push({
          name: line,
          playerClass: newClass,
        });
      }
    }

    if (parsedPlayers.length === 0) {
      setFeedback({ type: "error", text: "Masukkan minimal 1 nama pemain." });
      return;
    }

    const data = await runAction(
      "bulk-add",
      `/api/sessions/${sessionId}/players`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: parsedPlayers }),
      },
      `${parsedPlayers.length} pemain berhasil ditambahkan!`
    );

    if (data) {
      setBulkText("");
      setShowBulk(false);
    }
  }

  async function handleToggleChecked(playerId: string, nextChecked: boolean) {
    await runAction(
      `att-${playerId}`,
      `/api/sessions/${sessionId}/players/${playerId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checked: nextChecked }),
      }
    );
  }

  async function handleChangeClass(playerId: string, nextClass: PlayerClass) {
    await runAction(
      `cls-${playerId}`,
      `/api/sessions/${sessionId}/players/${playerId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerClass: nextClass }),
      }
    );
  }

  async function handleDeletePlayer(playerId: string) {
    await runAction(
      `del-${playerId}`,
      `/api/sessions/${sessionId}/players/${playerId}`,
      { method: "DELETE" },
      "Pemain dihapus dari daftar."
    );
  }

  async function handleSaveCourts(nextCount: number) {
    const safeCount = Math.max(1, Math.min(20, nextCount));
    setCourtCount(safeCount);
    await runAction(
      "courts",
      `/api/sessions/${sessionId}/courts`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtCount: safeCount, autoFillNewCourts: false }),
      },
      `Jumlah lapangan diatur menjadi ${safeCount}.`
    );
  }

  async function handleAddDynamicCourt() {
    const nextCount = Math.min(20, courtCount + 1);
    setCourtCount(nextCount);
    await runAction(
      "add-court",
      `/api/sessions/${sessionId}/courts`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtCount: nextCount, autoFillNewCourts: true }),
      },
      `Lapangan ${nextCount} ditambahkan & dijadwalkan!`
    );
  }

  async function handleGenerateMatchmaking() {
    await runAction(
      "matchmaking",
      `/api/sessions/${sessionId}/matchmaking`,
      { method: "POST" }
    );
  }

  async function handleCompleteMatch(matchId: string) {
    const s = scores[matchId];
    const body: Record<string, number> = {};
    if (s?.a !== undefined && s.a !== "") body.teamAScore = Number(s.a);
    if (s?.b !== undefined && s.b !== "") body.teamBScore = Number(s.b);

    await runAction(
      `complete-${matchId}`,
      `/api/matches/${matchId}/complete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      "Pertandingan ditandai selesai."
    );
  }

  async function handleSwapSelect(playerId: string) {
    if (!swapMode) return;
    if (!swapFirstPlayerId) {
      setSwapFirstPlayerId(playerId);
      return;
    }
    if (swapFirstPlayerId === playerId) {
      setSwapFirstPlayerId(null);
      return;
    }

    const res = await runAction(
      "swap",
      "/api/matches/swap",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          firstPlayerId: swapFirstPlayerId,
          secondPlayerId: playerId,
        }),
      },
      "Posisi pemain berhasil ditukar!"
    );

    if (res) {
      setSwapFirstPlayerId(null);
      setSwapMode(false);
    }
  }

  async function handleReplaceWithExisting(newPlayerId: string) {
    if (!replaceTarget) return;
    const res = await runAction(
      "replace-player",
      `/api/matches/${replaceTarget.matchId}/replace`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldPlayerId: replaceTarget.playerId,
          newPlayerId,
          markLeftEarly: replaceMarkLeft,
        }),
      }
    );
    if (res) {
      setReplaceTarget(null);
    }
  }

  async function handleReplaceWithNew(e: React.FormEvent) {
    e.preventDefault();
    if (!replaceTarget) return;
    const trimmed = replaceNewName.trim();
    if (!trimmed) return;

    const res = await runAction(
      "replace-player",
      `/api/matches/${replaceTarget.matchId}/replace`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldPlayerId: replaceTarget.playerId,
          newPlayerName: trimmed,
          newPlayerClass: replaceNewClass,
          markLeftEarly: replaceMarkLeft,
        }),
      }
    );
    if (res) {
      setReplaceNewName("");
      setReplaceTarget(null);
    }
  }

  function buildWhatsAppScheduleText() {
    const lines: string[] = [
      `🏸 *${sessionTitle}*`,
      `📅 ${sessionDateLabel}`,
      ...(location ? [`📍 ${location}`] : []),
      "",
    ];

    if (ongoingMatches.length > 0) {
      lines.push("*JADWAL LAPANGAN AKTIF:*");
      for (const m of ongoingMatches) {
        const teamA = m.teamA
          .map((p) => `${p.name} (${p.playerClass})`)
          .join(" & ");
        const teamB = m.teamB
          .map((p) => `${p.name} (${p.playerClass})`)
          .join(" & ");
        lines.push(
          `• Lapangan ${m.courtNumber} (R${m.roundNumber}): ${teamA} *vs* ${teamB}`
        );
      }
      lines.push("");
    }

    if (waitingList.length > 0) {
      lines.push("*WAITING LIST / CADANGAN:*");
      waitingList.forEach((p, i) => {
        lines.push(
          `${i + 1}. ${p.name} (Kelas ${p.playerClass} • Main ${p.matchesPlayed}x)`
        );
      });
    } else if (ongoingMatches.length === 0) {
      lines.push(`Total Pemain Hadir: ${checkedCount} orang`);
    }

    return lines.join("\n");
  }

  async function handleCopySchedule() {
    try {
      await navigator.clipboard.writeText(buildWhatsAppScheduleText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({ type: "error", text: "Gagal menyalin jadwal." });
    }
  }

  function handleShareWhatsApp() {
    const text = encodeURIComponent(buildWhatsAppScheduleText());
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-sm font-medium ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Top Grid: Quick Add Player + Court & Matchmaking Controls */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Add Player Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tambah Pemain (Kelas A–F)
              </h2>
              <p className="text-xs text-slate-500">
                Kelas A = tertinggi, Kelas F = pemula.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBulk((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ListPlus className="h-3.5 w-3.5" />
              <span>{showBulk ? "Input Satuan" : "Tambah Massal"}</span>
            </button>
          </div>

          {!showBulk ? (
            <form onSubmit={handleAddPlayer} className="mt-4 space-y-3">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ketik nama pemain..."
                  className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busyAction === "add-player"}
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{busyAction === "add-player" ? "..." : "Tambah"}</span>
                </button>
              </div>

              {/* 6 Class Quick Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-slate-500">
                  Pilih Kelas:
                </span>
                {PLAYER_CLASSES.map((cls) => {
                  const active = newClass === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setNewClass(cls)}
                      className={`min-h-[36px] min-w-[44px] rounded-xl border px-3 py-1 text-xs font-bold transition ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </form>
          ) : (
            <form onSubmit={handleBulkAdd} className="mt-4 space-y-3">
              <textarea
                rows={4}
                required
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={"Budi - A\nRina - B\nAndi - C\nSari - F"}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">
                  Format per baris: <strong>Nama - Kelas</strong> (A sampai F)
                </p>
                <button
                  type="submit"
                  disabled={busyAction === "bulk-add"}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <ListPlus className="h-3.5 w-3.5" />
                  <span>
                    {busyAction === "bulk-add"
                      ? "Menambahkan..."
                      : "Simpan Semua Pemain"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Court & Matchmaking Control Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Lapangan &amp; Matchmaking
              </h2>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
                {checkedCount} Hadir
              </span>
            </div>

            {/* Court Stepper */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  disabled={courtCount <= 1 || busyAction === "courts"}
                  onClick={() => handleSaveCourts(courtCount - 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  title="Kurangi lapangan"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[92px] text-center text-sm font-bold text-slate-900">
                  {courtCount} Lapangan
                </span>
                <button
                  type="button"
                  disabled={courtCount >= 20 || busyAction === "courts"}
                  onClick={() => handleSaveCourts(courtCount + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  title="Tambah lapangan"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddDynamicCourt}
                disabled={busyAction === "add-court"}
                title="Tambah 1 lapangan mendadak dan langsung isi jadwal tanpa mengganggu pertandingan berjalan"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>+1 Lapangan &amp; Isi</span>
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={handleGenerateMatchmaking}
              disabled={busyAction === "matchmaking" || checkedCount < 4}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Play className="h-4 w-4" />
              <span>
                {busyAction === "matchmaking"
                  ? "Menghitung Matchmaking..."
                  : checkedCount < 4
                    ? `Butuh ${4 - checkedCount} Pemain Hadir Lagi`
                    : "Generate Jadwal Ganda Seimbang"}
              </span>
            </button>

            {ongoingMatches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSwapMode((v) => !v);
                  setSwapFirstPlayerId(null);
                }}
                className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  swapMode
                    ? "border-amber-500 bg-amber-500 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>
                  {swapMode ? "Batalkan Mode Tukar" : "Tukar Posisi Pemain Manual"}
                </span>
              </button>
            )}
          </div>
        </section>
      </div>

      {swapMode && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-900">
          {swapFirstPlayerId
            ? "Pilih pemain kedua (di lapangan yang sama, lapangan lain, atau dari Waiting List) untuk ditukar posisinya."
            : "Mode Tukar Aktif: Klik pemain pertama pada kartu lapangan atau Waiting List."}
        </div>
      )}

      {/* Active Courts Board */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            Pertandingan Berlangsung ({ongoingMatches.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySchedule}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin Jadwal</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Bagikan WhatsApp</span>
            </button>
          </div>
        </div>

        {ongoingMatches.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada pertandingan yang berlangsung. Tambahkan minimal 4 pemain lalu tekan{" "}
            <strong>&ldquo;Generate Jadwal Ganda Seimbang&rdquo;</strong>.
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {ongoingMatches.map((match) => (
              <div
                key={match.id}
                className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm"
              >
                {/* Court Header */}
                <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-700 px-5 py-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">
                      Lapangan {match.courtNumber}
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium">
                      Ronde {match.roundNumber}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      match.scoreDiff === 0
                        ? "bg-emerald-100 text-emerald-900"
                        : match.scoreDiff === 1
                          ? "bg-sky-100 text-sky-900"
                          : "bg-amber-200 text-amber-950"
                    }`}
                  >
                    {match.scoreDiff === 0
                      ? "Seimbang"
                      : match.scoreDiff === 1
                        ? "Cukup Seimbang"
                        : "Penyesuaian"}
                  </span>
                </div>

                {/* Teams with Court Net Divider */}
                <div className="relative grid grid-cols-1 divide-y divide-dashed divide-emerald-200 bg-gradient-to-b from-emerald-50/40 to-white sm:grid-cols-[1fr_auto_1fr] sm:divide-y-0">
                  {/* Team A */}
                  <div className="min-w-0 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tim A
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {match.teamA.map((p) => {
                        const selected = swapFirstPlayerId === p.playerId;
                        return (
                          <div
                            key={p.playerId}
                            className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                              selected
                                ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                                : swapMode
                                  ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40"
                                  : "border-slate-200/80 bg-white"
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!swapMode}
                              onClick={() => handleSwapSelect(p.playerId)}
                              className={`flex min-w-0 flex-1 items-center justify-between gap-2 text-left ${
                                swapMode ? "cursor-pointer" : "cursor-default"
                              }`}
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {p.name}
                              </span>
                              <span className="shrink-0">
                                <SkillBadge playerClass={p.playerClass} compact />
                              </span>
                            </button>
                            {!swapMode && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplaceTarget({
                                    matchId: match.id,
                                    courtNumber: match.courtNumber,
                                    team: "A",
                                    playerId: p.playerId,
                                    playerName: p.name,
                                    playerClass: p.playerClass,
                                  });
                                  setReplaceMarkLeft(true);
                                  setReplaceNewClass(p.playerClass);
                                }}
                                title="Ganti pemain (misal pulang duluan)"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Ganti</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visual Net Divider */}
                  <div className="hidden items-center justify-center border-x border-dashed border-emerald-200 bg-emerald-50/60 px-1.5 sm:flex">
                    <span className="rounded-full border border-emerald-200 bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-emerald-700 shadow-2xs">
                      VS
                    </span>
                  </div>

                  {/* Team B */}
                  <div className="min-w-0 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tim B
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {match.teamB.map((p) => {
                        const selected = swapFirstPlayerId === p.playerId;
                        return (
                          <div
                            key={p.playerId}
                            className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                              selected
                                ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                                : swapMode
                                  ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40"
                                  : "border-slate-200/80 bg-white"
                            }`}
                          >
                            <button
                              type="button"
                              disabled={!swapMode}
                              onClick={() => handleSwapSelect(p.playerId)}
                              className={`flex min-w-0 flex-1 items-center justify-between gap-2 text-left ${
                                swapMode ? "cursor-pointer" : "cursor-default"
                              }`}
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {p.name}
                              </span>
                              <span className="shrink-0">
                                <SkillBadge playerClass={p.playerClass} compact />
                              </span>
                            </button>
                            {!swapMode && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplaceTarget({
                                    matchId: match.id,
                                    courtNumber: match.courtNumber,
                                    team: "B",
                                    playerId: p.playerId,
                                    playerName: p.name,
                                    playerClass: p.playerClass,
                                  });
                                  setReplaceMarkLeft(true);
                                  setReplaceNewClass(p.playerClass);
                                }}
                                title="Ganti pemain (misal pulang duluan)"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Ganti</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Complete Match Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    <input
                      type="number"
                      min={0}
                      max={99}
                      placeholder="Skor A"
                      value={scores[match.id]?.a ?? ""}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [match.id]: {
                            a: e.target.value,
                            b: prev[match.id]?.b ?? "",
                          },
                        }))
                      }
                      className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-xs text-slate-900"
                    />
                    <span className="font-bold text-slate-400">-</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      placeholder="Skor B"
                      value={scores[match.id]?.b ?? ""}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [match.id]: {
                            a: prev[match.id]?.a ?? "",
                            b: e.target.value,
                          },
                        }))
                      }
                      className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-xs text-slate-900"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCompleteMatch(match.id)}
                    disabled={busyAction === `complete-${match.id}`}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Selesai</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Waiting List + Players Roster */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Waiting List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Waiting List / Cadangan ({waitingList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pemain hadir yang menunggu giliran (prioritas main paling sedikit).
              </p>
            </div>
            <Clock className="h-5 w-5 shrink-0 text-amber-500" />
          </div>

          {waitingList.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Tidak ada pemain di waiting list saat ini.
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {waitingList.map((p, idx) => {
                const selected = swapFirstPlayerId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition ${
                      selected
                        ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                        : swapMode
                          ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50/40"
                          : "border-slate-100 bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!swapMode}
                      onClick={() => handleSwapSelect(p.id)}
                      className={`flex min-w-0 flex-1 items-center gap-3 text-left ${
                        swapMode ? "cursor-pointer" : "cursor-default"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 font-mono text-xs font-bold text-amber-800">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Sudah main: {p.matchesPlayed}x
                        </p>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <SkillBadge playerClass={p.playerClass} compact />
                      {!swapMode && (
                        <button
                          type="button"
                          disabled={busyAction === `att-${p.id}`}
                          onClick={() => handleToggleChecked(p.id, false)}
                          title="Tandai pulang duluan (keluar dari jadwal)"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <LogOut className="h-3 w-3" />
                          <span>Pulang</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* All Players Roster */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Daftar Pemain ({players.length})
            </h2>
            <p className="text-xs text-slate-500">
              Centang hadir, ubah kelas A–F kapan saja, atau hapus pemain.
            </p>
          </div>

          {players.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada pemain. Tambahkan pemain di formulir atas.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busyAction === `att-${p.id}`}
                      onClick={() => handleToggleChecked(p.id, !p.checked)}
                      className="shrink-0 transition hover:scale-105 disabled:opacity-50"
                      title={p.checked ? "Tandai belum hadir" : "Tandai hadir"}
                    >
                      {p.checked ? (
                        <CheckSquare className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-300" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.isCurrentlyPlaying
                          ? "Sedang main"
                          : p.checked
                            ? `Hadir • Main ${p.matchesPlayed}x`
                            : "Pulang / Istirahat"}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <select
                      aria-label={`Ubah kelas ${p.name}`}
                      value={p.playerClass}
                      disabled={busyAction === `cls-${p.id}`}
                      onChange={(e) =>
                        handleChangeClass(p.id, e.target.value as PlayerClass)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none"
                    >
                      {PLAYER_CLASSES.map((cls) => (
                        <option key={cls} value={cls}>
                          Kelas {cls}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={p.isCurrentlyPlaying || busyAction === `del-${p.id}`}
                      onClick={() => handleDeletePlayer(p.id)}
                      title={
                        p.isCurrentlyPlaying
                          ? "Selesaikan pertandingan dulu sebelum menghapus"
                          : "Hapus pemain"
                      }
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Session Leaderboard */}
      {leaderboard.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Statistik Sesi (Menang / Kalah)
              </h2>
              <p className="text-xs text-slate-500">
                Rekap pertandingan selesai yang tercatat skornya.
              </p>
            </div>
            <Award className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[340px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400">
                  <th className="py-2 pr-3">Pemain</th>
                  <th className="px-2 py-2 text-center">Main</th>
                  <th className="px-2 py-2 text-center text-emerald-700">Menang</th>
                  <th className="px-2 py-2 text-center text-rose-600">Kalah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((row) => (
                  <tr key={row.playerId}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {row.name}
                        </span>
                        <SkillBadge playerClass={row.playerClass} compact />
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono font-semibold text-slate-700">
                      {row.played}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono font-bold text-emerald-700">
                      {row.wins}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono font-semibold text-rose-600">
                      {row.losses}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Completed Matches History */}
      {completedMatches.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Riwayat Pertandingan Selesai ({completedMatches.length})
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {completedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-700">
                    Lap {m.courtNumber} (R{m.roundNumber})
                  </span>
                  <p className="mt-1 text-slate-600">
                    {m.teamA.map((p) => `${p.name} (${p.playerClass})`).join(" & ")}{" "}
                    <span className="font-semibold text-slate-400">vs</span>{" "}
                    {m.teamB.map((p) => `${p.name} (${p.playerClass})`).join(" & ")}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {m.teamAScore !== null && m.teamBScore !== null ? (
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono font-bold text-slate-800">
                      {m.teamAScore} - {m.teamBScore}
                    </span>
                  ) : (
                    <span className="text-slate-400">Selesai</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {/* Replace Player Modal (Ganti Orang / Pulang Duluan) */}
      {replaceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ganti Pemain di Lapangan {replaceTarget.courtNumber}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Mengganti <strong>{replaceTarget.playerName}</strong> (Kelas{" "}
                  {replaceTarget.playerClass}) di Tim {replaceTarget.team}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplaceTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Checkbox mark left early */}
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-medium text-amber-950">
              <input
                type="checkbox"
                checked={replaceMarkLeft}
                onChange={(e) => setReplaceMarkLeft(e.target.checked)}
                className="h-4 w-4 rounded border-amber-400 text-emerald-600"
              />
              <span>
                Tandai <strong>{replaceTarget.playerName}</strong> sudah pulang
                (tidak ikut jadwal ronde berikutnya)
              </span>
            </label>

            {/* Option 1: Pick from Waiting List */}
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Pilih dari Waiting List ({waitingList.length})
              </p>
              {waitingList.length === 0 ? (
                <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                  Tidak ada pemain di Waiting List. Anda bisa masukkan pemain pengganti baru di bawah.
                </p>
              ) : (
                <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                  {waitingList.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      disabled={busyAction === "replace-player"}
                      onClick={() => handleReplaceWithExisting(wp.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm transition hover:border-emerald-400 hover:bg-emerald-50/50 disabled:opacity-50"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">{wp.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Sudah main: {wp.matchesPlayed}x
                        </p>
                      </div>
                      <SkillBadge playerClass={wp.playerClass} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Option 2: Add brand-new substitute */}
            <form
              onSubmit={handleReplaceWithNew}
              className="mt-5 border-t border-slate-100 pt-4"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Atau Masukkan Pemain Pengganti Baru
              </p>
              <div className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  required
                  value={replaceNewName}
                  onChange={(e) => setReplaceNewName(e.target.value)}
                  placeholder="Nama pengganti..."
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <select
                  value={replaceNewClass}
                  onChange={(e) =>
                    setReplaceNewClass(e.target.value as PlayerClass)
                  }
                  className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  {PLAYER_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>
                      Kelas {cls}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={busyAction === "replace-player"}
                className="mt-3 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busyAction === "replace-player"
                  ? "Mengganti..."
                  : "Masukkan Pengganti Baru"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
