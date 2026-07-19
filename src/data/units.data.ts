import { AbilityId, UnitId, UnitRole, type UnitConfig } from '@/core/types';

/**
 * Every unit's balance lives here and nowhere else. The combat, AI and UI
 * layers all read from this table — there are no hardcoded stats anywhere
 * in gameplay code. To add a new unit: add a config entry + a silhouette
 * in TextureFactory. No engine changes required.
 *
 * Counter design: each unit is strong against exactly two others
 * (`strongAgainst`), forming a non-transitive web so no single unit
 * dominates. Bonus damage for a favorable matchup is applied by
 * CombatSystem (see COUNTER_DAMAGE_BONUS).
 */
export const UNITS: Record<UnitId, UnitConfig> = {
  [UnitId.BasicSoldier]: {
    id: UnitId.BasicSoldier,
    name: 'Basic Soldier',
    role: UnitRole.Melee,
    stats: { maxHealth: 120, damage: 14, armor: 4, moveSpeed: 55, attackSpeed: 1.1, range: 50, energyCost: 3, critChance: 0.05, critMultiplier: 1.5 },
    ability: AbilityId.SecondWind,
    abilityCooldown: 8,
    description: 'Cheap, reliable line infantry. The backbone of every push.',
    strengths: ['Low energy cost lets you deploy in numbers', 'Closes distance quickly on squishy backline units'],
    weaknesses: ['Falls quickly to armored or high-damage units'],
    strongAgainst: [UnitId.Archer, UnitId.Mage],
    color: 0xe8e8f0,
    unlockLevel: 1,
    unlockCost: 0
  },
  [UnitId.HeavySoldier]: {
    id: UnitId.HeavySoldier,
    name: 'Heavy Soldier',
    role: UnitRole.Tank,
    stats: { maxHealth: 260, damage: 18, armor: 14, moveSpeed: 32, attackSpeed: 0.8, range: 55, energyCost: 5, critChance: 0.03, critMultiplier: 1.5 },
    ability: AbilityId.ShieldWall,
    abilityCooldown: 10,
    description: 'A slow-moving wall of armor built to soak damage at the front.',
    strengths: ['Heavy armor shrugs off low-damage attackers', 'Anchors a lane so ranged units can fire safely behind it'],
    weaknesses: ['Slow — easily kited by ranged and fast units'],
    strongAgainst: [UnitId.BasicSoldier, UnitId.Assassin],
    color: 0xb0b8c8,
    unlockLevel: 2,
    unlockCost: 150
  },
  [UnitId.Archer]: {
    id: UnitId.Archer,
    name: 'Archer',
    role: UnitRole.Ranged,
    stats: { maxHealth: 80, damage: 20, armor: 1, moveSpeed: 45, attackSpeed: 1.2, range: 260, energyCost: 4, critChance: 0.12, critMultiplier: 1.8 },
    ability: AbilityId.PrecisionShot,
    abilityCooldown: 6,
    description: 'Long-range harasser. Deals steady damage before melee ever arrives.',
    strengths: ['Outranges most melee units', 'Excellent against slow, high-armor targets'],
    weaknesses: ['Very low health — dies instantly if reached by fast melee'],
    strongAgainst: [UnitId.HeavySoldier, UnitId.Giant],
    color: 0x7fdcff,
    unlockLevel: 1,
    unlockCost: 0
  },
  [UnitId.Spearman]: {
    id: UnitId.Spearman,
    name: 'Spearman',
    role: UnitRole.Melee,
    stats: { maxHealth: 140, damage: 17, armor: 6, moveSpeed: 48, attackSpeed: 1.0, range: 90, energyCost: 4, critChance: 0.06, critMultiplier: 1.5 },
    ability: AbilityId.PiercingThrow,
    abilityCooldown: 7,
    description: 'Reach infantry designed to bleed out large, slow-moving threats.',
    strengths: ['Extra reach hits before enemies can retaliate', 'Piercing throw hits everything in a line'],
    weaknesses: ['Outranged by casters and archers'],
    strongAgainst: [UnitId.Giant, UnitId.Knight],
    color: 0xffd27f,
    unlockLevel: 1,
    unlockCost: 0
  },
  [UnitId.Knight]: {
    id: UnitId.Knight,
    name: 'Knight',
    role: UnitRole.Melee,
    stats: { maxHealth: 200, damage: 26, armor: 8, moveSpeed: 62, attackSpeed: 1.0, range: 55, energyCost: 6, critChance: 0.08, critMultiplier: 1.6 },
    ability: AbilityId.Charge,
    abilityCooldown: 9,
    description: 'Fast, hard-hitting shock cavalry that punishes a weak backline.',
    strengths: ['High mobility reaches ranged units before they can kite', 'Strong all-around stat line'],
    weaknesses: ['Loses straight fights against reach and heavy units'],
    strongAgainst: [UnitId.Archer, UnitId.Mage],
    color: 0xff8a5c,
    unlockLevel: 3,
    unlockCost: 220
  },
  [UnitId.Mage]: {
    id: UnitId.Mage,
    name: 'Mage',
    role: UnitRole.Ranged,
    stats: { maxHealth: 90, damage: 30, armor: 0, moveSpeed: 40, attackSpeed: 0.6, range: 240, energyCost: 6, critChance: 0.05, critMultiplier: 1.5 },
    ability: AbilityId.Fireball,
    abilityCooldown: 8,
    splashRadius: 70,
    description: 'Area-damage caster that punishes clustered infantry pushes.',
    strengths: ['Splash damage devastates grouped melee units', 'Long range keeps it safe behind the line'],
    weaknesses: ['No armor — dies in one or two hits if reached'],
    strongAgainst: [UnitId.BasicSoldier, UnitId.Spearman],
    color: 0xb388ff,
    unlockLevel: 4,
    unlockCost: 260
  },
  [UnitId.Assassin]: {
    id: UnitId.Assassin,
    name: 'Assassin',
    role: UnitRole.Assassin,
    stats: { maxHealth: 95, damage: 34, armor: 2, moveSpeed: 78, attackSpeed: 1.3, range: 45, energyCost: 5, critChance: 0.3, critMultiplier: 2.2 },
    ability: AbilityId.Backstab,
    abilityCooldown: 10,
    description: 'Extremely fast striker that dives past the frontline to burst down support.',
    strengths: ['Highest crit chance in the roster', 'Backstab lets it skip the frontline entirely'],
    weaknesses: ['Very low health — dies to a single hit from tanks or giants'],
    strongAgainst: [UnitId.Mage, UnitId.Healer],
    color: 0xff4d6d,
    unlockLevel: 5,
    unlockCost: 300
  },
  [UnitId.Healer]: {
    id: UnitId.Healer,
    name: 'Healer',
    role: UnitRole.Support,
    stats: { maxHealth: 100, damage: 8, armor: 2, moveSpeed: 42, attackSpeed: 0.8, range: 150, energyCost: 4, critChance: 0.02, critMultiplier: 1.3 },
    ability: AbilityId.GroupHeal,
    abilityCooldown: 6,
    healAmount: 18,
    description: 'Keeps the push alive by mending nearby allies over time.',
    strengths: ['Wins long attrition fights by out-sustaining bigger investments', 'Multiplies the value of every unit near it'],
    weaknesses: ['No self-defense — priority target for fast strikers'],
    strongAgainst: [UnitId.Giant, UnitId.Commander],
    color: 0x7dffb0,
    unlockLevel: 6,
    unlockCost: 340
  },
  [UnitId.Giant]: {
    id: UnitId.Giant,
    name: 'Giant',
    role: UnitRole.Siege,
    stats: { maxHealth: 520, damage: 46, armor: 12, moveSpeed: 18, attackSpeed: 0.6, range: 65, energyCost: 9, critChance: 0.04, critMultiplier: 1.5 },
    ability: AbilityId.GroundSlam,
    abilityCooldown: 12,
    splashRadius: 40,
    description: 'A colossal, expensive breakthrough unit that flattens whatever stands in front of it.',
    strengths: ['Enormous health pool absorbs entire volleys', 'Ground Slam clears anything clustered around it'],
    weaknesses: ['Extremely slow — easily kited and focus-fired by ranged units'],
    strongAgainst: [UnitId.HeavySoldier, UnitId.Knight],
    color: 0x9a6bff,
    unlockLevel: 8,
    unlockCost: 480
  },
  [UnitId.Commander]: {
    id: UnitId.Commander,
    name: 'Commander',
    role: UnitRole.Support,
    stats: { maxHealth: 180, damage: 16, armor: 6, moveSpeed: 40, attackSpeed: 0.9, range: 70, energyCost: 7, critChance: 0.06, critMultiplier: 1.5 },
    ability: AbilityId.RallyCry,
    abilityCooldown: 15,
    description: 'A battlefield leader whose Rally Cry turns an ordinary push into a decisive one.',
    strengths: ['Rally Cry buffs the damage of every nearby ally', 'Turns cheap units into serious threats'],
    weaknesses: ['High value target — burst damage erases its buff window'],
    strongAgainst: [UnitId.BasicSoldier, UnitId.HeavySoldier],
    color: 0xffe066,
    unlockLevel: 7,
    unlockCost: 400
  }
};

export const UNIT_LIST: UnitConfig[] = Object.values(UNITS);

/** Multiplier applied when an attacker's `strongAgainst` list includes the defender. */
export const COUNTER_DAMAGE_BONUS = 1.25;
