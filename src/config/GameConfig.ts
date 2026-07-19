/**
 * Central tuning file. Anything that could conceivably need adjusting for
 * balance, performance or screen layout lives here rather than scattered
 * as magic numbers through the codebase.
 */
export const GameConfig = {
  world: {
    // Design resolution: portrait, matches a common modern iPhone safe area.
    width: 720,
    height: 1280,
    laneX: 360, // horizontal center of the single starting lane
    playerBaseY: 1180,
    enemyBaseY: 300, // leaves headroom for the base sprite + health bar, which are anchored at their bottom edge
    spawnPlayerY: 1080,
    spawnEnemyY: 400,
    groundFrictionY: 0 // reserved for future terrain effects
  },
  fps: {
    target: 60
  },
  energy: {
    tickIntervalMs: 100 // energy regen resolution
  },
  ai: {
    decisionIntervalMs: 850, // how often the AI evaluates the board
    minDecisionIntervalMs: 400, // fastest decision cadence at max difficulty
    scoutMemorySeconds: 6 // how long the AI "remembers" recent player deploys for counter-play
  },
  combat: {
    baseAttackRange: 48, // fallback melee engagement distance
    hitStopMs: 60 // brief pause-on-hit for game feel
  },
  camera: {
    shakeDurationMs: 180,
    shakeIntensity: 0.006
  },
  pool: {
    unitsPerTeam: 40,
    projectiles: 60,
    particlesBurst: 120
  },
  economy: {
    xpPerLevel: [0, 100, 240, 420, 650, 940, 1300, 1750, 2300, 3000, 3900],
    coinRewardMultiplierPerStar: 0.5
  },
  storage: {
    saveKey: 'crimson-line:save:v1'
  }
} as const;
