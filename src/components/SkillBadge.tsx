import type { PlayerClass } from "@/db/schema";

const CLASS_STYLES: Record<
  PlayerClass,
  { bg: string; text: string; border: string }
> = {
  A: {
    bg: "bg-rose-500/15",
    text: "text-rose-300",
    border: "border-rose-400/35",
  },
  B: {
    bg: "bg-amber-500/15",
    text: "text-amber-300",
    border: "border-amber-400/35",
  },
  C: {
    bg: "bg-sky-500/15",
    text: "text-sky-300",
    border: "border-sky-400/35",
  },
  D: {
    bg: "bg-indigo-500/15",
    text: "text-indigo-300",
    border: "border-indigo-400/35",
  },
  E: {
    bg: "bg-teal-500/15",
    text: "text-teal-300",
    border: "border-teal-400/35",
  },
  F: {
    bg: "bg-[#BEF264]/15",
    text: "text-[#BEF264]",
    border: "border-[#BEF264]/35",
  },
};

export function SkillBadge({
  playerClass,
  compact = false,
}: {
  playerClass: PlayerClass;
  compact?: boolean;
}) {
  const style = CLASS_STYLES[playerClass];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${style.bg} ${style.text} ${style.border}`}
    >
      {compact ? playerClass : `Kelas ${playerClass}`}
    </span>
  );
}
