import { Brain, Menu, Search, Sparkles, X } from 'lucide-react';
import { TOTAL_MISSION_XP } from '../data/missions.js';

export default function Header({
  species,
  xp,
  searchQuery,
  onSearch,
  onToggleLeft,
  onToggleRight,
  leftOpen,
  rightOpen,
}) {
  return (
    <header className="relative z-40 flex items-center justify-between gap-3 border-b border-white/5 bg-black/40 px-4 py-3 backdrop-blur-md lg:px-10 lg:py-4">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleLeft}
          aria-expanded={leftOpen}
          aria-label={leftOpen ? 'Close species matrix' : 'Open species matrix'}
          className="focus-ring rounded-xl border border-white/10 bg-white/5 p-2 text-white/70 transition-colors hover:bg-white/15 md:hidden"
        >
          {leftOpen ? <X size={16} /> : <Menu size={16} />}
        </button>

        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-xl shadow-lg transition-colors duration-500"
          style={{ backgroundColor: species.color }}
        >
          <Brain className="text-slate-950" size={22} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base font-black uppercase leading-none tracking-tight lg:text-lg">NeuroAtlas</h1>
            <span className="hidden rounded bg-white/10 px-2 py-0.5 font-mono text-[9px] text-cyan-300 sm:inline">
              LAB v4.0
            </span>
          </div>
          <p className="mt-1 hidden text-[9px] font-bold uppercase tracking-[0.3em] text-white/40 sm:block">
            Comparative Neuroanatomy
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-5">
        <div className="hidden items-center rounded-full border border-white/10 bg-white/5 px-4 py-2 md:flex">
          <Search size={14} className="mr-2.5 text-white/40" aria-hidden="true" />
          <input
            type="search"
            placeholder="Filter taxa…"
            aria-label="Filter species"
            className="w-32 border-none bg-transparent text-xs text-white outline-none transition-all placeholder:text-white/30 focus:w-44"
            value={searchQuery}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>

        <div
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-1.5 sm:gap-2 sm:px-3.5"
          title={`${xp} of ${TOTAL_MISSION_XP + 1400} XP available`}
        >
          <Sparkles size={13} className="text-cyan-400" aria-hidden="true" />
          <span className="font-mono text-xs font-bold text-cyan-300">
            {xp.toLocaleString('en-US')} XP
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleRight}
          aria-expanded={rightOpen}
          aria-label={rightOpen ? 'Close telemetry' : 'Open telemetry'}
          className="focus-ring rounded-xl border border-white/10 bg-white/5 p-2 text-white/70 transition-colors hover:bg-white/15 xl:hidden"
        >
          {rightOpen ? <X size={16} /> : <Menu size={16} />}
        </button>
      </div>
    </header>
  );
}
