import { motion } from 'framer-motion';
import { Orbit, RotateCcw, Scissors, Sliders, Zap } from 'lucide-react';

const AXES = [
  { id: 'sagittal', label: 'Sagittal' },
  { id: 'coronal', label: 'Coronal' },
  { id: 'axial', label: 'Axial' },
];

function Pill({ active, activeClass, onClick, icon: Icon, children, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`focus-ring flex w-full items-center gap-2 rounded-2xl border px-3 py-2.5 text-[9px] font-bold uppercase tracking-wider backdrop-blur-md transition-all sm:text-[10px] lg:gap-2.5 lg:px-4 lg:py-3 ${
        active ? activeClass : 'border-white/15 bg-black/60 text-white/80 hover:bg-white/10'
      }`}
    >
      <Icon size={14} className="shrink-0" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </button>
  );
}

export default function ViewportControls({
  neuralMode,
  onNeuralMode,
  exploded,
  onExploded,
  slice,
  onSlice,
  autoRotate,
  onAutoRotate,
  onReset,
}) {
  return (
    <div className="pointer-events-auto absolute bottom-20 right-3 z-20 flex w-[10.5rem] flex-col items-end gap-2 sm:w-[12rem] lg:bottom-24 lg:right-7 lg:w-[16rem] lg:gap-2.5">
      <Pill
        active={neuralMode}
        activeClass="border-cyan-300 bg-cyan-500/90 text-slate-950 shadow-lg"
        onClick={() => onNeuralMode(!neuralMode)}
        icon={Zap}
        title="Toggle the animated synapse cloud and cortical glow"
      >
        Synapses: {neuralMode ? 'On' : 'Off'}
      </Pill>

      <Pill
        active={exploded}
        activeClass="border-purple-300 bg-purple-500/90 text-white shadow-lg"
        onClick={() => onExploded(!exploded)}
        icon={Sliders}
        title="Separate the hemispheres and hindbrain along anatomical axes"
      >
        Dissect: {exploded ? 'Split' : 'Intact'}
      </Pill>

      <Pill
        active={slice.enabled}
        activeClass="border-amber-300 bg-amber-400/90 text-slate-950 shadow-lg"
        onClick={() => onSlice({ enabled: !slice.enabled })}
        icon={Scissors}
        title="Clip the model with a plane to reveal internal structures"
      >
        Section: {slice.enabled ? 'Live' : 'Off'}
      </Pill>

      {slice.enabled && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full rounded-2xl border border-white/15 bg-black/80 p-3.5 backdrop-blur-xl"
        >
          <div className="mb-2.5 flex gap-1.5" role="group" aria-label="Section plane">
            {AXES.map((axis) => (
              <button
                key={axis.id}
                type="button"
                onClick={() => onSlice({ axis: axis.id })}
                aria-pressed={slice.axis === axis.id}
                className={`focus-ring flex-1 rounded-xl px-2 py-1.5 text-[9px] font-black uppercase tracking-wider transition-colors ${
                  slice.axis === axis.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/5 text-white/60 hover:bg-white/15'
                }`}
              >
                {axis.label}
              </button>
            ))}
          </div>
          <label className="block font-mono text-[9px] uppercase tracking-widest text-white/40">
            Plane offset {slice.offset.toFixed(2)}
            <input
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={slice.offset}
              onChange={(event) => onSlice({ offset: Number(event.target.value) })}
              className="mt-2 w-full accent-amber-400"
            />
          </label>
          <p className="mt-2 text-[10px] leading-relaxed text-white/50">
            Corpus callosum, hippocampus, ventricles and thalamus are exposed while the plane is live.
          </p>
        </motion.div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onAutoRotate(!autoRotate)}
          aria-pressed={autoRotate}
          title="Toggle idle auto-rotation"
          className={`focus-ring rounded-2xl border p-3 backdrop-blur-md transition-all ${
            autoRotate
              ? 'border-white/25 bg-white/15 text-white'
              : 'border-white/15 bg-black/60 text-white/50 hover:bg-white/10'
          }`}
        >
          <Orbit size={15} aria-hidden="true" />
          <span className="sr-only">Auto-rotate</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          title="Reset camera (or double-click the model)"
          className="focus-ring rounded-2xl border border-white/15 bg-black/60 p-3 text-white/70 backdrop-blur-md transition-all hover:bg-white/10"
        >
          <RotateCcw size={15} aria-hidden="true" />
          <span className="sr-only">Reset view</span>
        </button>
      </div>
    </div>
  );
}
