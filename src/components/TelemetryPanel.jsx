import { motion } from 'framer-motion';
import { formatMass, formatNeurons } from '../lib/format.js';

function Stat({ label, value, title }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.04] p-3.5" title={title}>
      <p className="mb-1 text-[9px] font-bold uppercase tracking-widest text-white/40">{label}</p>
      <p className="text-sm font-black">{value}</p>
    </div>
  );
}

export default function TelemetryPanel({ species, selectedRegion, hoverZone, onSelectRegion }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5">
        <Stat label="Neurons" value={species.neurons} title={`Basis: ${species.neuronBasis}`} />
        <Stat
          label="Brain mass"
          value={species.brainMassG == null ? species.weight : formatMass(species.brainMassG)}
        />
        <Stat label="Body ratio" value={species.ratio} title="Brain mass : body mass" />
        <Stat label="Lifespan" value={species.lifespan} />
      </div>

      {species.corticalNeurons != null && (
        <p className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 font-mono text-[10px] text-white/45">
          Cortical subset: {formatNeurons(species.corticalNeurons)} · basis {species.neuronBasis}
        </p>
      )}

      <div className="space-y-3">
        <p className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40">
          Anatomical regions — click to inspect
        </p>
        {species.regions.map((region) => {
          const isSelected = selectedRegion?.id === region.id;
          const isHovered = hoverZone && region.zones.includes(hoverZone);
          return (
            <button
              key={region.id}
              type="button"
              onClick={() => onSelectRegion(region)}
              aria-pressed={isSelected}
              className={`focus-ring w-full rounded-2xl border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-white/35 bg-white/15 shadow-lg'
                  : isHovered
                    ? 'border-white/25 bg-white/10'
                    : 'border-white/5 bg-white/[0.03] hover:bg-white/10'
              }`}
            >
              <span className="mb-2 flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold">{region.name}</span>
                <span className="shrink-0 font-mono text-[10px] font-bold" style={{ color: species.color }}>
                  {region.dominance}%
                </span>
              </span>
              <span className="block h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.span
                  key={`${species.id}-${region.id}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${region.dominance}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="block h-full rounded-full"
                  style={{ backgroundColor: species.color }}
                />
              </span>
              <span className="mt-2 block font-mono text-[9px] uppercase tracking-widest text-white/30">
                {region.energy} metabolic load
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
