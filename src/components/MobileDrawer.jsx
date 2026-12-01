import { motion } from 'framer-motion';
import { X } from 'lucide-react';

/**
 * Full-height slide-over for phone and tablet layouts.
 *
 * Rendered at the document root rather than inside <main>: <main> establishes
 * its own stacking context, which would pin any fixed child beneath the header
 * no matter how high its z-index.
 */
export default function MobileDrawer({ side = 'left', title, onClose, hideAt = 'md', children }) {
  const isLeft = side === 'left';
  const hideClass = { lg: 'lg:hidden', xl: 'xl:hidden' }[hideAt] ?? 'md:hidden';

  return (
    <motion.aside
      initial={{ x: isLeft ? '-100%' : '100%' }}
      animate={{ x: 0 }}
      exit={{ x: isLeft ? '-100%' : '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      role="dialog"
      aria-label={title}
      className={`custom-scrollbar fixed top-0 z-80 block h-full w-[min(22rem,90vw)] overflow-y-auto border-white/10 bg-[#05080f]/97 pb-28 backdrop-blur-2xl ${
        isLeft ? 'left-0 border-r' : 'right-0 border-l'
      } ${hideClass}`}
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#05080f]/95 px-4 py-3 backdrop-blur-xl">
        <h2 className="truncate text-[11px] font-black uppercase tracking-[0.2em] text-white/85">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="focus-ring rounded-full bg-white/5 p-2 text-white/60 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X size={16} />
        </button>
      </header>
      <div className="space-y-4 p-4">{children}</div>
    </motion.aside>
  );
}
