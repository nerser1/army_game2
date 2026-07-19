import type { Team, UnitConfig, UnitStats } from '@/core/types';
import type { UnitDeps } from '@/game/entities/Unit';
import type { Unit } from '@/game/entities/Unit';
import { UnitFactory } from '@/game/entities/UnitFactory';
import { EnergySystem } from './EnergySystem';
import { GameConfig } from '@/config/GameConfig';

/**
 * The only place a deploy request turns into energy being spent and a unit
 * appearing on the field. Keeping this separate from UnitFactory means the
 * "can I afford this" business rule stays independent of the pooling /
 * rendering mechanics.
 */
export class SpawnSystem {
  constructor(private readonly factory: UnitFactory) {}

  tryDeploy(
    team: Team,
    config: UnitConfig,
    stats: UnitStats,
    energy: EnergySystem,
    deps: UnitDeps,
    abilityCooldownMultiplier: number
  ): Unit | null {
    if (!energy.spend(stats.energyCost)) return null;

    const x = GameConfig.world.laneX;
    const y = team === 'player' ? GameConfig.world.spawnPlayerY : GameConfig.world.spawnEnemyY;
    return this.factory.deploy(team, config, stats, x, y, deps, abilityCooldownMultiplier);
  }
}
