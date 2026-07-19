import type { Team, UnitId } from '@/core/types';

/**
 * Shared contract between Unit and Base so CombatSystem and TargetingSystem
 * can operate on either without knowing which one they're hitting.
 */
export interface Combatant {
  readonly team: Team;
  readonly unitId?: UnitId; // undefined for bases
  readonly x: number;
  readonly y: number;
  readonly armor: number;
  readonly isAlive: boolean;
  takeDamage(amount: number, crit: boolean): void;
}
