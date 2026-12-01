import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { GitCompare, X } from 'lucide-react';
import { SPECIES_DATA, SPECIES_LIST } from '../data/species.js';
import { formatMass, formatNeurons, formatRatio, formatYears, logScale } from '../lib/format.js';

const METRICS = [
  {
    id: 'neurons',
    label: 'Neurons',
    get: (s) => s.neuronCount,
    display: (s) => (s.neuronCount == null ? s.neurons : formatNeurons(s.neuronCount)),
    note: (s) => s.neuronBasis,
    log: true,
  },
  {
    id: 'mass',
    label: 'Brain mass',
    get: (s) => s.brainMassG,
    display: (s) => (s.brainMassG == null ? 'n/a' : formatMass(s.brainMassG)),
    log: true,
  },
  {
    id: 'ratio',
    label: 'Brain : body (inverted — higher bar is a relatively bigger brain)',
    get: (s) => (s.ratioValue ? 1000 / s.ratioValue : null),
    display: (s) => (s.ratioValue ? formatRatio(s.ratioValue) : 'n/a'),
    log: false,
  },
  {
    id: 'lifespan',
    label: 'Lifespan',
    get: (s) => s.lifespanYears,
    display: (s) => formatYears(s.lifespanYears),
    log: true,
  },
];

const INDEX_KEYS = [
  ['cognition', 'Cognition'],
  ['sensory', 'Sensory'],
  ['motor', 'Motor'],
  ['social', 'Social'],
  ['memory', 'Memory'],
];

function MetricRow({ metric, a, b }) {
  const aValue = metric.get(a);
  const bValue = metric.get(b);
  const max = Math.max(aValue ?? 0, bValue ?? 0, 0.0001);
  const width = (value) => (metric.log ? logScale(value, max) : ((value ?? 0) / max) * 100);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="mb-3 text-[9px] font-black uppercase tracking-[0.2em] text-white/40">{metric.label}</p>
      {[a, b].map((species, index) => (
        <div key={species.id} className={index ? 'mt-3' : ''}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-[11px] font-bold text-white/80">{species.commonName}</span>
            <span className="shrink-0 font-mono text-[11px] font-black" style={{ color: species.color }}>
              {metric.display(species)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${width(metric.get(species))}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{ backgroundColor: species.color }}
            />
          </div>
          {metric.note && (
            <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-white/25">
              {metric.note(species)}
            </p>
          )}
        </div>
      ))}
      {metric.log && (
        <p className="mt-3 font-mono text-[9px] uppercase tracking-widest text-white/20">Log scale</p>
      )}
    </div>
  );
}

export default function ComparisonOverlay({ speciesA, onClose, onSelectSpecies, initialCompareId }) {
  const [aId, setAId] = useState(speciesA.id);
  const [bId, setBId] = useState(
    initialCompareId && initialCompareId !== speciesA.id
      ? initialCompareId
      : speciesA.id === 'human'
        ? 'octopus'
        : 'human',
  );

  const a = SPECIES_DATA[aId] ?? speciesA;
  const b = SPECIES_DATA[bId] ?? SPECIES_DATA.human;

  const verdict = useMemo(() => {
    if (a.neuronCount && b.neuronCount) {
      const ratio = a.neuronCount / b.neuronCount;
      const leader = ratio >= 1 ? a : b;
      const factor = ratio >= 1 ? ratio : 1 / ratio;
      return `${leader.commonName} carries about ${factor.toFixed(factor > 10 ? 0 : 1)}× the reported neuron count — but note the bases (${a.neuronBasis} vs ${b.neuronBasis}) and that architecture, not raw count, drives most capability differences.`;
    }
    return `${a.commonName} and ${b.commonName} report neuron counts on different bases (${a.neuronBasis} vs ${b.neuronBasis}), so the comparison is qualitative.`;
  }, [a, b]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Comparative neuro-analysis"
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/85 p-3 backdrop-blur-2xl md:p-10"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[32px] border border-white/15 bg-[#090d16] shadow-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <GitCompare className="text-cyan-400" size={20} aria-hidden="true" />
            <h2 className="text-base font-black uppercase tracking-wider md:text-lg">
              Comparative Neuro-Analysis
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={aId}
              onChange={(event) => setAId(event.target.value)}
              aria-label="Specimen one"
              className="focus-ring rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white outline-none"
            >
              {SPECIES_LIST.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">
                  {s.commonName}
                </option>
              ))}
            </select>
            <span className="font-mono text-[10px] text-white/40">vs</span>
            <select
              value={bId}
              onChange={(event) => setBId(event.target.value)}
              aria-label="Specimen two"
              className="focus-ring rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white outline-none"
            >
              {SPECIES_LIST.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">
                  {s.commonName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="focus-ring rounded-full bg-white/5 p-2 text-white/70 transition-all hover:bg-white/15 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="custom-scrollbar flex-1 overflow-y-auto p-5 md:p-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[a, b].map((species, index) => (
              <article
                key={species.id}
                className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center"
              >
                <div
                  className="absolute left-1/2 top-4 size-28 -translate-x-1/2 rounded-full opacity-25 blur-[70px]"
                  style={{ backgroundColor: species.color }}
                />
                <p className="relative font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
                  Specimen 0{index + 1}
                </p>
                <h3 className="relative mt-1 text-2xl font-black tracking-tight">{species.commonName}</h3>
                <p
                  className="relative mt-1 font-mono text-[11px] uppercase tracking-widest"
                  style={{ color: species.color }}
                >
                  {species.name}
                </p>
                <p className="relative mt-4 text-xs leading-relaxed text-white/70">{species.specialty}</p>
                <button
                  type="button"
                  onClick={() => onSelectSpecies(species)}
                  className="focus-ring relative mt-4 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white/80 transition-colors hover:bg-white/15"
                >
                  Load in 3D
                </button>
              </article>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {METRICS.map((metric) => (
              <MetricRow key={metric.id} metric={metric} a={a} b={b} />
            ))}
          </div>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="mb-4 text-[9px] font-black uppercase tracking-[0.2em] text-white/40">
              Modelled capability profile
            </p>
            <div className="space-y-3">
              {INDEX_KEYS.map(([key, label]) => (
                <div key={key} className="grid grid-cols-[4.5rem_1fr] items-center gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">{label}</span>
                  <div className="space-y-1">
                    {[a, b].map((species) => (
                      <div key={species.id} className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${species.indices[key]}%` }}
                            transition={{ duration: 0.6 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: species.color }}
                          />
                        </div>
                        <span className="w-7 shrink-0 text-right font-mono text-[9px] text-white/40">
                          {species.indices[key]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-white/40">
              Capability indices are visualisation heuristics built for this lab, not measured scores.
            </p>
          </div>

          <p className="mt-5 rounded-2xl border border-cyan-400/15 bg-cyan-500/5 p-4 text-xs leading-relaxed text-white/70">
            {verdict}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
