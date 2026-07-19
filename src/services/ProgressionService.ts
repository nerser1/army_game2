import type { PlayerProgress, UnitConfig, UnitId, UnitStats } from '@/core/types';
import { GameConfig } from '@/config/GameConfig';
import { bus } from '@/core/EventBus';
import { UPGRADES, upgradeCostForLevel, getUpgrade } from '@/data/upgrades.data';
import { UNITS } from '@/data/units.data';
import { LEVELS } from '@/data/levels.data';
import type { ISaveService } from './SaveService';

/**
 * Owns all meta-progression: currency, XP/level, unlocks and the upgrade
 * tree. It is the single writer of `PlayerProgress` — everything else
 * (React screens, the battle scene) reads through this service or reacts
 * to the `economy:*` / `save:updated` events it emits.
 */
export class ProgressionService {
  private progress: PlayerProgress;

  constructor(private readonly saveService: ISaveService) {
    this.progress = saveService.load();
  }

  getProgress(): PlayerProgress {
    return this.progress;
  }

  private persist(): void {
    this.saveService.save(this.progress);
    bus.emit('save:updated', undefined);
  }

  addCoins(delta: number): void {
    this.progress.coins = Math.max(0, this.progress.coins + delta);
    bus.emit('economy:coinsChanged', { coins: this.progress.coins, delta });
    this.persist();
  }

  addXp(delta: number): void {
    this.progress.xp += delta;
    let leveledUp = false;
    const table = GameConfig.economy.xpPerLevel;
    while (this.progress.playerLevel < table.length && this.progress.xp >= table[this.progress.playerLevel]) {
      this.progress.playerLevel += 1;
      leveledUp = true;
    }
    bus.emit('economy:xpChanged', { xp: this.progress.xp, delta, leveledUp });
    this.persist();
  }

  completeLevel(levelId: number, coins: number, xp: number): void {
    this.progress.stats.battlesPlayed += 1;
    this.progress.stats.battlesWon += 1;
    if (!this.progress.completedLevels.includes(levelId)) {
      this.progress.completedLevels.push(levelId);
    }
    const nextLevel = LEVELS.find((l) => l.id === levelId + 1);
    if (nextLevel && !this.progress.unlockedLevels.includes(nextLevel.id)) {
      this.progress.unlockedLevels.push(nextLevel.id);
    }
    const unitToUnlock = LEVELS.find((l) => l.id === levelId)?.introducesUnitId;
    if (unitToUnlock && !this.progress.unlockedUnits.includes(unitToUnlock)) {
      this.progress.unlockedUnits.push(unitToUnlock);
    }
    this.addCoins(coins);
    this.addXp(xp);
  }

  recordBattleLoss(): void {
    this.progress.stats.battlesPlayed += 1;
    this.persist();
  }

  recordDamageDealt(amount: number): void {
    this.progress.stats.totalDamageDealt += amount;
  }

  recordUnitDeployed(): void {
    this.progress.stats.unitsDeployed += 1;
  }

  isUnitUnlocked(unitId: UnitId): boolean {
    return this.progress.unlockedUnits.includes(unitId);
  }

  purchaseUnit(unitId: UnitId): boolean {
    const config = UNITS[unitId];
    if (this.isUnitUnlocked(unitId) || this.progress.coins < config.unlockCost) return false;
    this.progress.coins -= config.unlockCost;
    this.progress.unlockedUnits.push(unitId);
    this.persist();
    return true;
  }

  getUpgradeLevel(upgradeId: string): number {
    return this.progress.upgradeLevels[upgradeId] ?? 0;
  }

  getUpgradeCost(upgradeId: string): number {
    const upgrade = getUpgrade(upgradeId);
    if (!upgrade) return Infinity;
    return upgradeCostForLevel(upgrade, this.getUpgradeLevel(upgradeId));
  }

  purchaseUpgrade(upgradeId: string): boolean {
    const upgrade = getUpgrade(upgradeId);
    if (!upgrade) return false;
    const level = this.getUpgradeLevel(upgradeId);
    if (level >= upgrade.maxLevel) return false;
    const cost = upgradeCostForLevel(upgrade, level);
    if (this.progress.coins < cost) return false;
    this.progress.coins -= cost;
    this.progress.upgradeLevels[upgradeId] = level + 1;
    this.persist();
    return true;
  }

  updateSettings(patch: Partial<PlayerProgress['settings']>): void {
    this.progress.settings = { ...this.progress.settings, ...patch };
    this.persist();
  }

  resetProgress(): void {
    this.progress = this.saveService.reset();
    bus.emit('save:updated', undefined);
  }

  /** Ability cooldown multiplier from the "Battlefield Tactics" upgrade (lower = faster cooldowns). */
  getAbilityCooldownMultiplier(): number {
    const upgrade = getUpgrade('tactics');
    if (!upgrade) return 1;
    const level = this.getUpgradeLevel('tactics');
    return Math.max(0.5, 1 - upgrade.valuePerLevel * level);
  }

  /**
   * Applies all purchased global upgrades on top of a unit's base stats.
   * Base balance in units.data.ts never mutates — this always derives a
   * fresh, effective stat block at deploy time.
   */
  getEffectiveStats(unit: UnitConfig): UnitStats {
    const base = unit.stats;
    const pct = (upgradeId: string) => {
      const upgrade = getUpgrade(upgradeId);
      if (!upgrade) return 0;
      return upgrade.valuePerLevel * this.getUpgradeLevel(upgradeId);
    };

    return {
      ...base,
      maxHealth: Math.round(base.maxHealth * (1 + pct('vitality'))),
      damage: Math.round(base.damage * (1 + pct('power'))),
      moveSpeed: base.moveSpeed * (1 + pct('mobility')),
      critChance: Math.min(0.95, base.critChance + pct('precision'))
    };
  }

  getPlayerMaxEnergyBonus(): number {
    return UPGRADES.find((u) => u.id === 'energyReserves')!.valuePerLevel * this.getUpgradeLevel('energyReserves');
  }

  getPlayerEnergyRegenBonus(): number {
    return UPGRADES.find((u) => u.id === 'energyFlow')!.valuePerLevel * this.getUpgradeLevel('energyFlow');
  }
}
