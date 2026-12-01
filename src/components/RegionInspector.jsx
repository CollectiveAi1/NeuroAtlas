import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function RegionInspector({ region, species, onClose }) {
  return (
    <motion.aside
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 15 }}
      className="pointer-events-auto absolute left-4 top-4 z-30 max-w-xs rounded-2xl border border-white/20 bg-black/85 p-4 shadow-2xl backdrop-blur-xl lg:left-auto lg:right-7 lg:top-28"
      aria-live="polite"
    >
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-xs font-black uppercase tracking-wider" style={{ color: species.color }}>
          {region.name}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close region inspector"
          className="focus-ring rounded text-white/40 transition-colors hover:text-white"
        >
          <X size={14} />
        </button>
      </div>
      <p className="text-xs leading-relaxed text-white/80">{region.function}</p>
      <div className="mt-2.5 flex justify-between border-t border-white/10 pt-2 font-mono text-[10px] text-white/50">
        <span>Dominance {region.dominance}%</span>
        <span>Load {region.energy}</span>
      </div>
      <p className="mt-1.5 font-mono text-[9px] uppercase tracking-widest text-white/30">
        Zones: {region.zones.join(' · ')}
      </p>
    </motion.aside>
  );
}
