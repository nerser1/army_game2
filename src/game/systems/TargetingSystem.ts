import type { Combatant } from '@/game/entities/Combatant';
import type { Unit } from '@/game/entities/Unit';
import type { Base } from '@/game/entities/Base';

/**
 * Single-lane engagement rule: a unit engages the nearest living enemy
 * unit standing between it and the enemy base. Once the lane in front of
 * it is clear, it marches on and targets the base directly. This is what
 * produces readable "front lines clash, then whoever breaks through hits
 * the base" battles rather than units skipping past each other.
 */
export class TargetingSystem {
  static findTarget(unit: Unit, enemyUnits: Unit[], enemyBase: Base): Combatant {
    const ahead = enemyUnits.filter((u) => u.isAlive && (unit.team === 'player' ? u.y <= unit.y : u.y >= unit.y));

    if (ahead.length === 0) return enemyBase;

    ahead.sort((a, b) => Math.abs(a.y - unit.y) - Math.abs(b.y - unit.y));
    return ahead[0];
  }
}
