import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, ChevronDown, Eye, ShieldAlert, Waves, Wind, Zap } from 'lucide-react';
import { STIMULI, latencyFor } from '../data/stimuli.js';
import { formatLatency } from '../lib/format.js';

const ICONS = { Eye, AudioLines, Wind, Zap, ShieldAlert };

/**
 * On a phone the tray starts collapsed so it cannot cover the model. The parent
 * remounts this component when the breakpoint changes, which re-runs the
 * initialiser rather than syncing props into state through an effect.
 */
export default function StimulusTray({ species, activeId, onFire, compact }) {
  const [open, setOpen] = useState(!compact);

  return (
    <div className="pointer-events-auto absolute bottom-20 left-3 z-20 w-[11.5rem] sm:w-[13rem] xl:bottom-24 xl:left-7 xl:w-[15rem]">
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mb-2 rounded-2xl border border-white/10 bg-black/80 p-3 backdrop-blur-xl xl:rounded-3xl xl:p-3.5"
          >
            <div className="space-y-1.5">
              {STIMULI.map((stimulus) => {
                const Icon = ICONS[stimulus.icon] ?? Zap;
                const latency = latencyFor(stimulus, species);
                const unavailable = latency == null;
                const isActive = activeId === stimulus.id;
                return (
                  <button
                    key={stimulus.id}
                    type="button"
                    disabled={unavailable}
                    onClick={() => onFire(stimulus)}
                    title={
                      unavailable
                        ? `${species.commonName} makes little use of this channel`
                        : stimulus.blurb
                    }
                    className={`focus-ring flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${
                      unavailable
                        ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-white/25'
                        : isActive
                          ? 'border-white/40 bg-white/15 text-white'
                          : 'border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10'
                    }`}
                    style={isActive ? { boxShadow: `0 0 18px ${stimulus.color}55` } : undefined}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon
                        size={13}
                        className="shrink-0"
                        style={{ color: unavailable ? undefined : stimulus.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-[11px] font-bold">{stimulus.label}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[9px] text-white/45">
                      {unavailable ? 'n/a' : formatLatency(latency)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 hidden text-[10px] leading-relaxed text-white/40 xl:block">
              Latencies are modelled order-of-magnitude figures, scaled per taxon.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="focus-ring flex w-full items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/70 px-3 py-2.5 backdrop-blur-xl transition-colors hover:bg-white/10"
      >
        <span className="flex items-center gap-2">
          <Waves size={14} className="text-cyan-400" aria-hidden="true" />
          <span className="font-mono text-[9px] font-black uppercase tracking-[0.18em] text-white/70">
            Stimuli
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`text-white/40 transition-transform ${open ? '' : 'rotate-180'}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}
