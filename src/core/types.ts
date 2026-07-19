/**
 * Shared domain types used across the engine, gameplay systems, AI and UI.
 * Kept dependency-free (no Phaser, no React) so any layer can import them.
 */

export type Team = 'player' | 'enemy';

export enum UnitRole {
  Melee = 'melee',
  Ranged = 'ranged',
  Tank = 'tank',
  Support = 'support',
  Assassin = 'assassin',
  Siege = 'siege'
}

export enum UnitId {
  BasicSoldier = 'basic_soldier',
  HeavySoldier = 'heavy_soldier',
  Archer = 'archer',
  Spearman = 'spearman',
  Knight = 'knight',
  Mage = 'mage',
  Assassin = 'assassin',
  Healer = 'healer',
  Giant = 'giant',
  Commander = 'commander'
}

export enum AbilityId {
  None = 'none',
  SecondWind = 'second_wind',
  ShieldWall = 'shield_wall',
  PrecisionShot = 'precision_shot',
  PiercingThrow = 'piercing_throw',
  Charge = 'charge',
  Fireball = 'fireball',
  Backstab = 'backstab',
  GroupHeal = 'group_heal',
  GroundSlam = 'ground_slam',
  RallyCry = 'rally_cry'
}

/** Base stat block every unit is built from. Balancing lives entirely in data. */
export interface UnitStats {
  maxHealth: number;
  damage: number;
  armor: number;
  moveSpeed: number; // px/sec along the lane
  attackSpeed: number; // attacks per second
  range: number; // px
  energyCost: number;
  critChance: number; // 0..1
  critMultiplier: number; // damage multiplier on crit
}

export interface UnitConfig {
  id: UnitId;
  name: string;
  role: UnitRole;
  stats: UnitStats;
  ability: AbilityId;
  abilityCooldown: number; // seconds, 0 = passive/no active ability
  splashRadius?: number; // for AoE attackers
  healAmount?: number; // for support units
  description: string;
  strengths: string[];
  weaknesses: string[];
  /** Unit ids this unit is strong against (used by the AI counter matrix and UI tooltips). */
  strongAgainst: UnitId[];
  color: number; // base tint, team color is applied on top
  unlockLevel: number;
  unlockCost: number;
}

export interface LevelWaveEntry {
  time: number; // seconds since level start
  unitId: UnitId;
  count: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  description: string;
  introducesUnitId?: UnitId;
  aiDifficulty: number; // 0..1, feeds AIController tuning
  aiStartingEnergy: number;
  aiMaxEnergy: number;
  aiEnergyRegenPerSec: number;
  playerStartingEnergy: number;
  playerMaxEnergy: number;
  playerEnergyRegenPerSec: number;
  enemyBaseHealth: number;
  playerBaseHealth: number;
  timeLimitSec: number;
  isBossLevel: boolean;
  scriptedWaves?: LevelWaveEntry[]; // optional deterministic opening beats before AI takes over
  rewardCoins: number;
  rewardXp: number;
  lanes: number; // number of parallel lanes (future multi-lane support)
}

export interface UpgradeConfig {
  id: string;
  name: string;
  description: string;
  appliesTo: 'global' | UnitId;
  stat: keyof UnitStats | 'maxEnergy' | 'energyRegen' | 'abilityCooldownReduction';
  valuePerLevel: number;
  maxLevel: number;
  baseCost: number;
  costGrowth: number; // multiplier per level
}

export interface PlayerProgress {
  coins: number;
  xp: number;
  playerLevel: number;
  unlockedLevels: number[];
  completedLevels: number[];
  unlockedUnits: UnitId[];
  upgradeLevels: Record<string, number>;
  stats: {
    battlesPlayed: number;
    battlesWon: number;
    totalDamageDealt: number;
    unitsDeployed: number;
  };
  settings: {
    musicVolume: number;
    sfxVolume: number;
    hapticsEnabled: boolean;
    reducedEffects: boolean;
  };
}

export type GamePhase = 'boot' | 'home' | 'levelSelect' | 'battle' | 'paused' | 'victory' | 'defeat' | 'upgrades' | 'settings';
