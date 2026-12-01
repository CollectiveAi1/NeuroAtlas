import { motion } from 'framer-motion';
import { EVOLUTION_STAGES } from '../data/evolution.js';
import { SPECIES_DATA } from '../data/species.js';
import { formatNeurons } from '../lib/format.js';

export default function TimelineView({ activeSpeciesId, onSelect }) {
  return (
    <div className="custom-scrollbar flex-1 overflow-y-auto p-5 md:p-8">
      <div className="mx-auto max-w-3xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400">Phylogenetic scaling</p>
        <h2 className="mb-2 mt-1 text-2xl font-black tracking-tight md:text-3xl">
          Evolutionary Brain Timeline
        </h2>
        <p className="mb-7 text-xs leading-relaxed text-white/50">
          {EVOLUTION_STAGES.length} branch points from the Cambrian to synthetic networks. Select any era
          to load that specimen in the 3D viewport.
        </p>

        <ol className="relative space-y-3 border-l border-white/10 pl-5">
          {EVOLUTION_STAGES.map((stage, index) => {
            const species = SPECIES_DATA[stage.speciesId];
            const isActive = activeSpeciesId === stage.speciesId;
            return (
              <motion.li
                key={stage.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(index * 0.03, 0.3) }}
              >
                <span
                  className="absolute -left-[5px] mt-6 size-2.5 rounded-full ring-4 ring-[#070b14]"
                  style={{ backgroundColor: species.color }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onSelect(species)}
                  aria-pressed={isActive}
                  className={`focus-ring group flex w-full items-center justify-between gap-4 rounded-3xl border p-4 text-left transition-all md:p-5 ${
                    isActive
                      ? 'border-white/30 bg-white/10'
                      : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="min-w-0 pr-2">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                        {stage.era}
                      </span>
                      {stage.synthetic && (
                        <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-indigo-300">
                          Off-tree
                        </span>
                      )}
                    </span>
                    <span className="mt-2 block text-base font-bold transition-colors group-hover:text-cyan-300 md:text-lg">
                      {stage.title}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-white/55">{stage.desc}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-xs font-bold" style={{ color: species.color }}>
                      {species.commonName}
                    </span>
                    <span className="block font-mono text-[10px] text-white/40">
                      {species.neuronCount == null ? species.neurons : formatNeurons(species.neuronCount)}
                    </span>
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
