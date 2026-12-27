"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PLAYER_CLASSES, type PlayerClass } from "@/db/schema";
import { SkillBadge } from "./SkillBadge";
import { ShuttlecockIcon } from "./ShuttlecockIcon";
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
  ListPlus,
  Minus,
  Plus,
  RefreshCw,
  LogOut,
  X,
  FastForward,
  Users,
  LayoutGrid,
  History,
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

type ActiveTab = "courts" | "players" | "history";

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

  const ongoingMatches = matches.filter((m) => m.status === "ongoing");
  const completedMatches = matches.filter((m) => m.status === "completed");
  const checkedPlayers = players.filter((p) => p.checked);
  const checkedCount = checkedPlayers.length;

  const [activeTab, setActiveTab] = useState<ActiveTab>(
    ongoingMatches.length > 0 ? "courts" : players.length < 4 ? "players" : "courts"
  );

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

  const [copied, setCopied] = useState(false);

  const playCounts = checkedPlayers.map((p) => p.matchesPlayed);
  const minPlayed = playCounts.length > 0 ? Math.min(...playCounts) : 0;
  const maxPlayed = playCounts.length > 0 ? Math.max(...playCounts) : 0;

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
      `Jumlah lapangan: ${safeCount}.`
    );
  }

  async function handleAddDynamicCourt() {
    const nextCount = Math.min(20, courtCount + 1);
    setCourtCount(nextCount);
    const res = await runAction(
      "add-court",
      `/api/sessions/${sessionId}/courts`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courtCount: nextCount, autoFillNewCourts: true }),
      },
      `Lapangan ${nextCount} ditambahkan & dijadwalkan!`
    );
    if (res) setActiveTab("courts");
  }

  async function handleGenerateMatchmaking() {
    const res = await runAction(
      "matchmaking",
      `/api/sessions/${sessionId}/matchmaking`,
      { method: "POST" }
    );
    if (res) setActiveTab("courts");
  }

  async function handleCompleteMatch(matchId: string, autoFillNext: boolean) {
    await runAction(
      `complete-${matchId}`,
      `/api/matches/${matchId}/complete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoFillNext }),
      },
      autoFillNext
        ? "Selesai & lapangan langsung diisi ronde berikutnya."
        : "Pertandingan ditandai selesai."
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
    if (res) setReplaceTarget(null);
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
    <div className="space-y-4">
      {/* Compact Sticky Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Court Stepper */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              disabled={courtCount <= 1 || busyAction === "courts"}
              onClick={() => handleSaveCourts(courtCount - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              title="Kurangi lapangan"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[68px] text-center text-xs font-bold text-slate-900">
              {courtCount} Lap
            </span>
            <button
              type="button"
              disabled={courtCount >= 20 || busyAction === "courts"}
              onClick={() => handleSaveCourts(courtCount + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              title="Tambah lapangan"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddDynamicCourt}
            disabled={busyAction === "add-court"}
            title="Tambah 1 lapangan mendadak & langsung isi"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-300 bg-white px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>+1 Lap &amp; Isi</span>
          </button>

          <span className="hidden rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 sm:inline-flex">
            {checkedCount} Hadir •{" "}
            {minPlayed === maxPlayed
              ? `Merata ${minPlayed}x`
              : `Main ${minPlayed}–${maxPlayed}x`}
          </span>
        </div>

        <button
          type="button"
          onClick={handleGenerateMatchmaking}
          disabled={busyAction === "matchmaking" || checkedCount < 4}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:flex-none"
        >
          <Play className="h-3.5 w-3.5" />
          <span>
            {busyAction === "matchmaking"
              ? "Menghitung..."
              : checkedCount < 4
                ? `Butuh ${4 - checkedCount} Pemain Lagi`
                : "Generate Jadwal"}
          </span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab("courts")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === "courts"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <LayoutGrid className="h-4 w-4 shrink-0" />
          <span>Lapangan</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
              activeTab === "courts"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {ongoingMatches.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("players")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === "players"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span>Pemain</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
              activeTab === "players"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {players.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition sm:text-sm ${
            activeTab === "history"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <History className="h-4 w-4 shrink-0" />
          <span>Riwayat</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] ${
              activeTab === "history"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {completedMatches.length}
          </span>
        </button>
      </div>

      {/* TAB 1: LAPANGAN + WAITING LIST */}
      {activeTab === "courts" && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Active Courts (Left 8 cols on desktop) */}
          <div className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {ongoingMatches.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSwapMode((v) => !v);
                      setSwapFirstPlayerId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      swapMode
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>{swapMode ? "Batal Tukar" : "Tukar Posisi"}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopySchedule}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>

            {swapMode && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                {swapFirstPlayerId
                  ? "Klik pemain kedua (di lapangan atau Waiting List) untuk ditukar."
                  : "Mode Tukar: Klik pemain pertama pada lapangan atau Waiting List."}
              </div>
            )}

            {ongoingMatches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Belum ada lapangan yang bermain
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {checkedCount < 4
                    ? "Buka tab Pemain untuk memasukkan minimal 4 pemain hadir."
                    : "Klik tombol Generate Jadwal di atas untuk memulai."}
                </p>
                {checkedCount < 4 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("players")}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Tambah Pemain</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {ongoingMatches.map((match) => (
                  <div
                    key={match.id}
                    className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs"
                  >
                    <div className="flex items-center justify-between bg-emerald-700 px-4 py-2.5 text-white">
                      <div className="flex items-center gap-2">
                        <ShuttlecockIcon className="h-4 w-4 text-lime-300" />
                        <span className="text-sm font-extrabold">
                          Lapangan {match.courtNumber}
                        </span>
                        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                          R{match.roundNumber}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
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

                    <div className="divide-y divide-dashed divide-emerald-200 bg-gradient-to-b from-emerald-50/40 to-white">
                      {/* Tim A */}
                      <div className="p-3">
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Tim A
                        </p>
                        <div className="space-y-1.5">
                          {match.teamA.map((p) => {
                            const selected = swapFirstPlayerId === p.playerId;
                            return (
                              <div
                                key={p.playerId}
                                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                                  selected
                                    ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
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
                                  <SkillBadge playerClass={p.playerClass} compact />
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
                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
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

                      {/* VS Net Divider Pill */}
                      <div className="relative flex items-center justify-center py-0">
                        <span className="-my-2.5 z-10 rounded-full border border-emerald-200 bg-lime-100 px-2.5 py-0.5 text-[10px] font-extrabold tracking-widest text-emerald-900 shadow-2xs">
                          VS
                        </span>
                      </div>

                      {/* Tim B */}
                      <div className="p-3">
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Tim B
                        </p>
                        <div className="space-y-1.5">
                          {match.teamB.map((p) => {
                            const selected = swapFirstPlayerId === p.playerId;
                            return (
                              <div
                                key={p.playerId}
                                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                                  selected
                                    ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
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
                                  <SkillBadge playerClass={p.playerClass} compact />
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
                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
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

                    {/* Footer Buttons */}
                    <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleCompleteMatch(match.id, false)}
                        disabled={busyAction === `complete-${match.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Selesai</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCompleteMatch(match.id, true)}
                        disabled={busyAction === `complete-${match.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <FastForward className="h-3.5 w-3.5" />
                        <span>
                          {busyAction === `complete-${match.id}`
                            ? "..."
                            : "Selesai & Isi Lagi"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waiting List Sidebar (Right 4 cols on desktop) */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4 lg:self-start">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">
                  Waiting List ({waitingList.length})
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">Urut prioritas</span>
            </div>

            {waitingList.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
                Tidak ada pemain menunggu.
              </p>
            ) : (
              <div className="mt-3 max-h-[52vh] space-y-1.5 overflow-y-auto pr-1">
                {waitingList.map((p, idx) => {
                  const selected = swapFirstPlayerId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                        selected
                          ? "border-amber-500 bg-amber-50 ring-2 ring-amber-400/30"
                          : "border-slate-100 bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!swapMode}
                        onClick={() => handleSwapSelect(p.id)}
                        className={`flex min-w-0 flex-1 items-center gap-2 text-left ${
                          swapMode ? "cursor-pointer" : "cursor-default"
                        }`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 font-mono text-[10px] font-bold text-amber-800">
                          {idx + 1}
                        </span>
                        <span className="truncate font-semibold text-slate-800">
                          {p.name}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          ({p.matchesPlayed}x)
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <SkillBadge playerClass={p.playerClass} compact />
                        {!swapMode && (
                          <button
                            type="button"
                            disabled={busyAction === `att-${p.id}`}
                            onClick={() => handleToggleChecked(p.id, false)}
                            title="Tandai pulang duluan"
                            className="rounded-lg border border-slate-200 bg-white p-1 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <LogOut className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: INPUT & DAFTAR PEMAIN */}
      {activeTab === "players" && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Add Player Form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5 lg:self-start">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Tambah Pemain (Kelas A–F)
                </h2>
                <p className="text-[11px] text-slate-500">
                  A = tertinggi • F = pemula
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulk((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ListPlus className="h-3.5 w-3.5" />
                <span>{showBulk ? "Satuan" : "Massal"}</span>
              </button>
            </div>

            {!showBulk ? (
              <form onSubmit={handleAddPlayer} className="mt-3 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ketik nama pemain..."
                    className="h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === "add-player"}
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{busyAction === "add-player" ? "..." : "Tambah"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {PLAYER_CLASSES.map((cls) => {
                    const active = newClass === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setNewClass(cls)}
                        className={`h-9 rounded-xl border text-xs font-bold transition ${
                          active
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300"
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              </form>
            ) : (
              <form onSubmit={handleBulkAdd} className="mt-3 space-y-2.5">
                <textarea
                  rows={5}
                  required
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={"Budi - A\nRina - B\nAndi - C\nSari - F"}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Format: <strong>Nama - Kelas</strong>
                  </span>
                  <button
                    type="submit"
                    disabled={busyAction === "bulk-add"}
                    className="inline-flex h-9 items-center gap-1 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <ListPlus className="h-3.5 w-3.5" />
                    <span>Simpan Semua</span>
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Players Roster */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Pemain ({checkedCount}/{players.length} Hadir)
              </h2>
              <span className="text-[11px] text-slate-400">
                Centang = Hadir
              </span>
            </div>

            {players.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                Belum ada pemain. Tambahkan di form sebelah kiri.
              </p>
            ) : (
              <div className="mt-3 max-h-[55vh] divide-y divide-slate-100 overflow-y-auto pr-1">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <button
                        type="button"
                        disabled={busyAction === `att-${p.id}`}
                        onClick={() => handleToggleChecked(p.id, !p.checked)}
                        className="shrink-0"
                        title={p.checked ? "Tandai pulang" : "Tandai hadir"}
                      >
                        {p.checked ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-300" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-800 sm:text-sm">
                          {p.name}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {p.isCurrentlyPlaying
                            ? "Sedang main"
                            : p.checked
                              ? `Hadir • ${p.matchesPlayed}x main`
                              : "Pulang"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <select
                        aria-label={`Ubah kelas ${p.name}`}
                        value={p.playerClass}
                        disabled={busyAction === `cls-${p.id}`}
                        onChange={(e) =>
                          handleChangeClass(p.id, e.target.value as PlayerClass)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                      >
                        {PLAYER_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={
                          p.isCurrentlyPlaying || busyAction === `del-${p.id}`
                        }
                        onClick={() => handleDeletePlayer(p.id)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: RIWAYAT */}
      {activeTab === "history" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Riwayat Pertandingan Selesai ({completedMatches.length})
            </h2>
            <span className="text-xs text-slate-500">
              {minPlayed === maxPlayed
                ? `Semua hadir merata ${minPlayed}x main`
                : `Rentang main: ${minPlayed}x – ${maxPlayed}x`}
            </span>
          </div>

          {completedMatches.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
              Belum ada pertandingan yang selesai.
            </p>
          ) : (
            <div className="mt-3 grid max-h-[55vh] gap-2.5 overflow-y-auto pr-1 md:grid-cols-2">
              {completedMatches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-slate-700">
                      Lap {m.courtNumber} • R{m.roundNumber}
                    </span>
                    <p className="mt-0.5 text-slate-600">
                      {m.teamA.map((p) => `${p.name} (${p.playerClass})`).join(" & ")}{" "}
                      <span className="font-semibold text-slate-400">vs</span>{" "}
                      {m.teamB.map((p) => `${p.name} (${p.playerClass})`).join(" & ")}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Selesai
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Replace Player Modal (Ganti Orang / Pulang Duluan) */}
      {replaceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ganti Pemain • Lapangan {replaceTarget.courtNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Mengganti <strong>{replaceTarget.playerName}</strong> (Kelas{" "}
                  {replaceTarget.playerClass})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplaceTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs font-medium text-amber-950">
              <input
                type="checkbox"
                checked={replaceMarkLeft}
                onChange={(e) => setReplaceMarkLeft(e.target.checked)}
                className="h-4 w-4 rounded border-amber-400 text-emerald-600"
              />
              <span>
                Tandai <strong>{replaceTarget.playerName}</strong> sudah pulang
              </span>
            </label>

            <div className="mt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. Pilih dari Waiting List ({waitingList.length})
              </p>
              {waitingList.length === 0 ? (
                <p className="mt-1.5 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-500">
                  Waiting List kosong. Masukkan pengganti baru di bawah.
                </p>
              ) : (
                <div className="mt-1.5 max-h-40 space-y-1.5 overflow-y-auto">
                  {waitingList.map((wp) => (
                    <button
                      key={wp.id}
                      type="button"
                      disabled={busyAction === "replace-player"}
                      onClick={() => handleReplaceWithExisting(wp.id)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-emerald-400 hover:bg-emerald-50/50 disabled:opacity-50"
                    >
                      <span className="font-semibold text-slate-800">
                        {wp.name}{" "}
                        <span className="font-normal text-slate-400">
                          ({wp.matchesPlayed}x)
                        </span>
                      </span>
                      <SkillBadge playerClass={wp.playerClass} compact />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleReplaceWithNew}
              className="mt-4 border-t border-slate-100 pt-3"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                2. Atau Pengganti Baru
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  required
                  value={replaceNewName}
                  onChange={(e) => setReplaceNewName(e.target.value)}
                  placeholder="Nama pengganti..."
                  className="h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <select
                  value={replaceNewClass}
                  onChange={(e) =>
                    setReplaceNewClass(e.target.value as PlayerClass)
                  }
                  className="h-9 rounded-xl border border-slate-300 bg-white px-2 text-xs font-bold text-slate-900"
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
                className="mt-2.5 h-9 w-full rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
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
