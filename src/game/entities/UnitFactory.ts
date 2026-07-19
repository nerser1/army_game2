import Phaser from 'phaser';
import type { Team, UnitConfig, UnitStats } from '@/core/types';
import { Unit, type UnitDeps } from './Unit';
import { ObjectPool } from '@/game/systems/ObjectPool';
import { GameConfig } from '@/config/GameConfig';

/**
 * Factory pattern over a per-team ObjectPool<Unit>. Callers never
 * instantiate Unit directly — they ask the factory to deploy a config +
 * stat block at a position, and to release it back to the pool on death.
 * This is the seam where "add a new unit" stays a data change: nothing
 * here branches on unit id.
 */
export class UnitFactory {
  private readonly pools: Record<Team, ObjectPool<Unit>>;

  constructor(scene: Phaser.Scene) {
    const makePool = () =>
      new ObjectPool<Unit>(
        () => new Unit(scene),
        () => undefined,
        (unit) => unit.release(),
        GameConfig.pool.unitsPerTeam / 2
      );
    this.pools = { player: makePool(), enemy: makePool() };
  }

  deploy(
    team: Team,
    config: UnitConfig,
    stats: UnitStats,
    x: number,
    y: number,
    deps: UnitDeps,
    abilityCooldownMultiplier: number
  ): Unit {
    const unit = this.pools[team].acquire();
    unit.spawn({ team, config, stats, x, y, deps, abilityCooldownMultiplier });
    return unit;
  }

  release(team: Team, unit: Unit): void {
    this.pools[team].release(unit);
  }

  activeUnits(team: Team): Unit[] {
    const result: Unit[] = [];
    this.pools[team].forEachActive((u) => result.push(u));
    return result;
  }

  activeCount(team: Team): number {
    return this.pools[team].activeCount;
  }

  releaseAll(): void {
    this.pools.player.releaseAll();
    this.pools.enemy.releaseAll();
  }
}
