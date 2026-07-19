import type { Combatant } from '@/game/entities/Combatant';
import type { Unit } from '@/game/entities/Unit';
import { COUNTER_DAMAGE_BONUS } from '@/data/units.data';
import { chance } from '@/utils/math';

export interface AttackResult {
  damage: number;
  crit: boolean;
  countered: boolean;
}

/**
 * Pure damage-resolution rules, deliberately kept stateless and separate
 * from Unit/Base so balance changes (armor curve, crit formula, counter
 * bonus) touch exactly one file and are trivially testable in isolation.
 */
export class CombatSystem {
  /** Diminishing-returns armor formula: 100 armor halves incoming damage. */
  static applyArmor(rawDamage: number, armor: number): number {
    return rawDamage * (100 / (100 + Math.max(0, armor)));
  }

  static resolveAttack(attacker: Unit, defender: Combatant): AttackResult {
    const crit = chance(attacker.stats.critChance);
    let damage = attacker.getEffectiveDamage() * (crit ? attacker.stats.critMultiplier : 1);

    const countered = defender.unitId !== undefined && attacker.config.strongAgainst.includes(defender.unitId);
    if (countered) damage *= COUNTER_DAMAGE_BONUS;

    damage = CombatSystem.applyArmor(damage, defender.armor);
    damage = Math.max(1, Math.round(damage));

    return { damage, crit, countered };
  }

  static applyAttack(attacker: Unit, defender: Combatant): AttackResult {
    const result = CombatSystem.resolveAttack(attacker, defender);
    defender.takeDamage(result.damage, result.crit);
    return result;
  }
}
