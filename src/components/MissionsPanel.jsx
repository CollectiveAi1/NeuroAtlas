import { CheckCircle2 } from 'lucide-react';
import { MISSIONS } from '../data/missions.js';

export default function MissionsPanel({ completed }) {
  return (
    <ul className="custom-scrollbar space-y-2 overflow-y-auto pr-1 md:max-h-56">
      {MISSIONS.map((mission) => {
        const done = completed.includes(mission.id);
        return (
          <li
            key={mission.id}
            title={mission.hint}
            className={`flex items-center justify-between rounded-2xl border p-3 text-xs ${
              done
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-white/10 bg-white/[0.03] text-white/60'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2
                size={15}
                className={done ? 'shrink-0 text-emerald-400' : 'shrink-0 text-white/20'}
                aria-hidden="true"
              />
              <span className="truncate font-medium">{mission.title}</span>
            </span>
            <span className="ml-2 shrink-0 font-mono text-[9px] font-bold opacity-75">
              +{mission.reward} XP
            </span>
          </li>
        );
      })}
    </ul>
  );
}
