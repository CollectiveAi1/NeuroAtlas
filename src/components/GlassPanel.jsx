export default function GlassPanel({ children, title, icon: Icon, className = '', badge, action }) {
  return (
    <section
      className={`overflow-hidden rounded-3xl border border-white/10 bg-[#0a0f18]/75 p-5 shadow-2xl backdrop-blur-xl ${className}`}
    >
      {(title || Icon) && (
        <header className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex min-w-0 items-center space-x-2.5">
            {Icon && <Icon size={16} className="shrink-0 text-cyan-400" aria-hidden="true" />}
            <h2 className="truncate text-[11px] font-black uppercase tracking-[0.2em] text-white/85">{title}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {badge && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[9px] uppercase text-cyan-300">
                {badge}
              </span>
            )}
            {action}
          </div>
        </header>
      )}
      {children}
    </section>
  );
}
