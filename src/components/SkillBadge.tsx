import type { PlayerClass } from "@/db/schema";

const CLASS_STYLES: Record<
  PlayerClass,
  { bg: string; text: string; border: string }
> = {
  A: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  B: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  C: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  D: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
  E: {
    bg: "bg-teal-50",
    text: "text-teal-700",
    border: "border-teal-200",
  },
  F: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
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
