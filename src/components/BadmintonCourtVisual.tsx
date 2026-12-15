export function BadmintonCourtVisual() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-emerald-900/90 to-emerald-950/95 p-4 shadow-2xl backdrop-blur-md sm:p-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold tracking-wide text-white sm:text-sm">
            Lapangan 1 • Ganda Seimbang
          </span>
        </div>
        <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
          Seimbang
        </span>
      </div>

      {/* Authentic Badminton Court Diagram */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border-2 border-emerald-300/60 bg-emerald-700/70 p-3 sm:p-4">
        {/* Court SVG markings */}
        <svg
          viewBox="0 0 400 220"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Outer doubles boundary */}
          <rect
            x="10"
            y="10"
            width="380"
            height="200"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
          />
          {/* Singles sidelines */}
          <line x1="10" y1="26" x2="390" y2="26" stroke="#ffffff" strokeWidth="1.5" />
          <line x1="10" y1="194" x2="390" y2="194" stroke="#ffffff" strokeWidth="1.5" />
          {/* Doubles back service lines */}
          <line x1="34" y1="10" x2="34" y2="210" stroke="#ffffff" strokeWidth="1.5" />
          <line x1="366" y1="10" x2="366" y2="210" stroke="#ffffff" strokeWidth="1.5" />
          {/* Short service lines */}
          <line x1="145" y1="10" x2="145" y2="210" stroke="#ffffff" strokeWidth="1.5" />
          <line x1="255" y1="10" x2="255" y2="210" stroke="#ffffff" strokeWidth="1.5" />
          {/* Center line left & right */}
          <line x1="10" y1="110" x2="145" y2="110" stroke="#ffffff" strokeWidth="1.5" />
          <line x1="255" y1="110" x2="390" y2="110" stroke="#ffffff" strokeWidth="1.5" />
          {/* Net center line */}
          <line
            x1="200"
            y1="4"
            x2="200"
            y2="216"
            stroke="#fde68a"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
        </svg>

        {/* Players overlay */}
        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          {/* Team A */}
          <div className="space-y-2 rounded-xl bg-slate-950/55 p-2.5 backdrop-blur-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Tim A
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs">
              <span className="truncate font-semibold text-white">Pemain 1</span>
              <span className="shrink-0 rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                Pro
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs">
              <span className="truncate font-semibold text-white">Pemain 2</span>
              <span className="shrink-0 rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                Beginner
              </span>
            </div>
          </div>

          {/* Net badge */}
          <div className="flex items-center justify-center">
            <span className="rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-200">
              VS
            </span>
          </div>

          {/* Team B */}
          <div className="space-y-2 rounded-xl bg-slate-950/55 p-2.5 backdrop-blur-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Tim B
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs">
              <span className="truncate font-semibold text-white">Pemain 3</span>
              <span className="shrink-0 rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                Intermediate
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs">
              <span className="truncate font-semibold text-white">Pemain 4</span>
              <span className="shrink-0 rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                Intermediate
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer status */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/35 px-3 py-2 text-[11px] text-emerald-100/85">
        <span>Hanya memproses pemain hadir (checked)</span>
        <span className="font-semibold text-emerald-300">Rotasi Adil</span>
      </div>
    </div>
  );
}
