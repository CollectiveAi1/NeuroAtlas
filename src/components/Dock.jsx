import { BookOpen, Compass, GitCompare, Layers, MessageSquare } from 'lucide-react';

const ITEMS = [
  { id: 'explore', icon: Layers, label: '3D Explore' },
  { id: 'timeline', icon: Compass, label: 'Evolution' },
  { id: 'compare', icon: GitCompare, label: 'Compare' },
  { id: 'quiz', icon: BookOpen, label: 'Quiz Lab' },
  { id: 'guide', icon: MessageSquare, label: 'Guide' },
];

export default function Dock({ activeTab, onNavigate }) {
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 lg:bottom-6"
    >
      <ul className="flex items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1.5 shadow-2xl backdrop-blur-2xl">
        {ITEMS.map((item) => {
          const isCurrent = activeTab === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                title={item.label}
                className={`focus-ring flex items-center justify-center rounded-full px-3 py-2.5 transition-all duration-300 sm:px-5 ${
                  isCurrent
                    ? 'bg-white font-black text-slate-950 shadow-md'
                    : 'font-bold text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon size={16} className="sm:mr-2" aria-hidden="true" />
                <span className="hidden whitespace-nowrap text-[10px] uppercase tracking-widest sm:inline">
                  {item.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
