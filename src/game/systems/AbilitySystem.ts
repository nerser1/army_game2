import { AbilityId } from '@/core/types';
import type { Unit } from '@/game/entities/Unit';
import type { EffectsManager } from '@/game/effects/EffectsManager';
import { Palette } from '@/game/engine/textures/palette';

export interface AbilityContext {
  allies: Unit[];
  enemies: Unit[];
  effects: EffectsManager;
}

/**
 * One entry per AbilityId — each unit's special ability is resolved here
 * when Unit fires its `onAbility` callback. Kept separate from Unit itself
 * so unit state stays generic (health/buffs/targeting) while all the
 * unique, flavorful behavior lives in a single readable table.
 */
export class AbilitySystem {
  static resolve(unit: Unit, ctx: AbilityContext): void {
    switch (unit.config.ability) {
      case AbilityId.SecondWind: {
        const amount = Math.round(unit.maxHealthValue * 0.18);
        unit.heal(amount);
        ctx.effects.ability(unit.x, unit.y, 0xffffff);
        ctx.effects.floatingNumber(unit.x, unit.y, `+${amount}`, 'heal');
        break;
      }

      case AbilityId.ShieldWall:
        unit.applyTemporaryBuff({ armorMult: 2.2, durationSec: 3 });
        ctx.effects.ability(unit.x, unit.y, 0xb0b8c8);
        break;

      case AbilityId.PrecisionShot:
        unit.applyTemporaryBuff({ damageMult: 1.8, durationSec: 1.2 });
        ctx.effects.ability(unit.x, unit.y, Palette.team.enemy.glow);
        break;

      case AbilityId.PiercingThrow: {
        if (!unit.target) break;
        const band = 44;
        const centerY = unit.target.y;
        ctx.enemies
          .filter((e) => e.isAlive && Math.abs(e.y - centerY) <= band)
          .forEach((e) => {
            const dmg = Math.round(unit.getEffectiveDamage() * 0.6);
            e.takeDamage(dmg, false);
            ctx.effects.floatingNumber(e.x, e.y, dmg);
          });
        ctx.effects.ability(unit.x, unit.y, 0xffd27f);
        break;
      }

      case AbilityId.Charge:
        unit.applyTemporaryBuff({ damageMult: 2.0, speedMult: 1.6, durationSec: 1 });
        ctx.effects.ability(unit.x, unit.y, 0xff8a5c);
        break;

      case AbilityId.Fireball: {
        if (!unit.target) break;
        const radius = unit.config.splashRadius ?? 70;
        const centerY = unit.target.y;
        ctx.enemies
          .filter((e) => e.isAlive && Math.abs(e.y - centerY) <= radius)
          .forEach((e) => {
            const dmg = Math.round(unit.getEffectiveDamage() * 0.8);
            e.takeDamage(dmg, false);
            ctx.effects.floatingNumber(e.x, e.y, dmg);
          });
        ctx.effects.ability(unit.target.x, unit.target.y, 0xb388ff);
        ctx.effects.screenShake(160, 0.006);
        break;
      }

      case AbilityId.Backstab: {
        const priority = ctx.enemies.filter((e) => e.isAlive).sort((a, b) => a.healthPercent - b.healthPercent)[0];
        if (!priority) break;
        const dmg = Math.round(unit.getEffectiveDamage() * 1.5);
        priority.takeDamage(dmg, true);
        ctx.effects.floatingNumber(priority.x, priority.y, dmg, 'crit');
        ctx.effects.ability(priority.x, priority.y, 0xff4d6d);
        break;
      }

      case AbilityId.GroupHeal: {
        const radius = 160;
        const amount = (unit.config.healAmount ?? 15) * 2;
        ctx.allies
          .filter((a) => a.isAlive && Math.abs(a.y - unit.y) <= radius)
          .forEach((a) => {
            a.heal(amount);
            ctx.effects.floatingNumber(a.x, a.y - 10, `+${amount}`, 'heal');
          });
        ctx.effects.ability(unit.x, unit.y, 0x7dffb0);
        break;
      }

      case AbilityId.GroundSlam: {
        const radius = (unit.config.splashRadius ?? 50) + 60;
        ctx.enemies
          .filter((e) => e.isAlive && Math.abs(e.y - unit.y) <= radius)
          .forEach((e) => {
            const dmg = Math.round(unit.getEffectiveDamage() * 0.7);
            e.takeDamage(dmg, false);
            ctx.effects.floatingNumber(e.x, e.y, dmg);
          });
        ctx.effects.screenShake(220, 0.01);
        ctx.effects.ability(unit.x, unit.y, 0x9a6bff);
        break;
      }

      case AbilityId.RallyCry: {
        const radius = 180;
        ctx.allies
          .filter((a) => a.isAlive && Math.abs(a.y - unit.y) <= radius)
          .forEach((a) => a.applyTemporaryBuff({ damageMult: 1.25, durationSec: 5 }));
        ctx.effects.ability(unit.x, unit.y, 0xffe066);
        break;
      }

      case AbilityId.None:
      default:
        break;
    }
  }
}
