import { motion } from 'framer-motion';
import { Brain, Search } from 'lucide-react';
import { formatNeurons } from '../lib/format.js';

function SpeciesCard({ species, isActive, onSelect }) {
  return (
    <motion.button
      type="button"
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onSelect}
      aria-pressed={isActive}
      className={`focus-ring relative mb-2.5 flex w-full items-center rounded-2xl border p-3.5 text-left backdrop-blur-md transition-colors duration-300 ${
        isActive
          ? 'border-white/35 bg-white/15 shadow-lg'
          : 'border-white/10 bg-white/[0.03] hover:bg-white/10'
      }`}
    >
      <span
        className="mr-3.5 flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
        style={{
          borderColor: isActive ? species.color : 'rgba(255,255,255,0.15)',
          backgroundColor: `${species.color}22`,
        }}
      >
        <Brain size={19} style={{ color: species.color }} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className={`truncate text-sm font-bold ${isActive ? 'text-white' : 'text-gray-300'}`}>
            {species.commonName}
          </span>
          {isActive && (
            <span className="rounded border border-cyan-400/30 bg-cyan-500/20 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-cyan-300">
              Active
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-widest text-white/40">
          {species.synthetic ? species.neurons : formatNeurons(species.neuronCount)} · {species.clade}
        </span>
      </span>
    </motion.button>
  );
}

export default function SpeciesMatrix({ species, activeId, onSelect, searchQuery, onSearch }) {
  return (
    <>
      <div className="mb-3 flex items-center rounded-2xl border border-white/10 bg-white/5 px-3 py-2 md:hidden">
        <Search size={14} className="mr-2 text-white/40" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Filter taxa…"
          aria-label="Filter species"
          className="w-full border-none bg-transparent text-xs text-white outline-none placeholder:text-white/30"
        />
      </div>
      <div className="custom-scrollbar min-h-0 overflow-y-auto pr-1 md:flex-1">
        {species.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-white/40">No taxa match that filter.</p>
        ) : (
          species.map((s) => (
            <SpeciesCard key={s.id} species={s} isActive={activeId === s.id} onSelect={() => onSelect(s)} />
          ))
        )}
      </div>
    </>
  );
}
