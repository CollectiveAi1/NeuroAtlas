import { describe, expect, it } from 'vitest';
import { MISSIONS, MISSION_IDS, TOTAL_MISSION_XP } from '../data/missions.js';

describe('missions', () => {
  it('has unique ids, rewards and hints', () => {
    expect(new Set(MISSION_IDS).size).toBe(MISSIONS.length);
    for (const mission of MISSIONS) {
      expect(mission.title).toBeTruthy();
      expect(mission.hint).toBeTruthy();
      expect(mission.reward).toBeGreaterThan(0);
    }
  });

  it('totals the advertised XP pool', () => {
    expect(TOTAL_MISSION_XP).toBe(MISSIONS.reduce((sum, m) => sum + m.reward, 0));
  });
});
