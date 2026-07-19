import type { UpgradeConfig } from '@/core/types';

/**
 * Global, data-driven upgrade tree. Every entry here is a *percentage or
 * flat modifier* applied on top of base UnitConfig stats at runtime by
 * ProgressionService — base unit balance in units.data.ts never changes.
 * This keeps meta-progression and moment-to-moment balance in two clean,
 * independently tunable layers.
 */
export const UPGRADES: UpgradeConfig[] = [
  {
    id: 'vitality',
    name: 'Vitality',
    description: 'Increases the max health of every unit you deploy.',
    appliesTo: 'global',
    stat: 'maxHealth',
    valuePerLevel: 0.04,
    maxLevel: 10,
    baseCost: 80,
    costGrowth: 1.4
  },
  {
    id: 'power',
    name: 'Striking Power',
    description: 'Increases the damage of every unit you deploy.',
    appliesTo: 'global',
    stat: 'damage',
    valuePerLevel: 0.035,
    maxLevel: 10,
    baseCost: 90,
    costGrowth: 1.4
  },
  {
    id: 'energyReserves',
    name: 'Energy Reserves',
    description: 'Raises your maximum energy, letting you field bigger pushes.',
    appliesTo: 'global',
    stat: 'maxEnergy',
    valuePerLevel: 1,
    maxLevel: 6,
    baseCost: 150,
    costGrowth: 1.6
  },
  {
    id: 'energyFlow',
    name: 'Energy Flow',
    description: 'Increases your energy regeneration rate.',
    appliesTo: 'global',
    stat: 'energyRegen',
    valuePerLevel: 0.06,
    maxLevel: 8,
    baseCost: 120,
    costGrowth: 1.45
  },
  {
    id: 'precision',
    name: 'Precision',
    description: 'Increases the critical hit chance of every unit.',
    appliesTo: 'global',
    stat: 'critChance',
    valuePerLevel: 0.01,
    maxLevel: 10,
    baseCost: 100,
    costGrowth: 1.35
  },
  {
    id: 'mobility',
    name: 'Mobility',
    description: 'Increases the movement speed of every unit.',
    appliesTo: 'global',
    stat: 'moveSpeed',
    valuePerLevel: 0.03,
    maxLevel: 8,
    baseCost: 90,
    costGrowth: 1.4
  },
  {
    id: 'tactics',
    name: 'Battlefield Tactics',
    description: 'Reduces the cooldown of every unit special ability.',
    appliesTo: 'global',
    stat: 'abilityCooldownReduction',
    valuePerLevel: 0.03,
    maxLevel: 8,
    baseCost: 130,
    costGrowth: 1.45
  }
];

export const getUpgrade = (id: string): UpgradeConfig | undefined => UPGRADES.find((u) => u.id === id);

export const upgradeCostForLevel = (upgrade: UpgradeConfig, currentLevel: number): number =>
  Math.round(upgrade.baseCost * Math.pow(upgrade.costGrowth, currentLevel));
