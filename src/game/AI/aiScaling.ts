import type { UnitConfig, UnitStats } from '@/core/types';

/**
 * The AI never reads player upgrades — its economy scales purely off the
 * level's `aiDifficulty` (0..1), applied uniformly to health and damage.
 * This is what "Escalate difficulty" means architecturally: harder levels
 * don't change AI logic, they change this one multiplier.
 */
export const getAIEffectiveStats = (config: UnitConfig, difficulty: number): UnitStats => {
  const mult = 1 + difficulty * 0.2;
  return {
    ...config.stats,
    maxHealth: Math.round(config.stats.maxHealth * mult),
    damage: Math.round(config.stats.damage * mult)
  };
};
