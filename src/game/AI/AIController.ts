import type { LevelConfig, UnitConfig, UnitId } from '@/core/types';
import { UNIT_LIST } from '@/data/units.data';
import { bus } from '@/core/EventBus';
import { GameConfig } from '@/config/GameConfig';
import { lerp, chance } from '@/utils/math';

export interface AIBoardSnapshot {
  enemyActiveCount: number; // AI's own units on field
  playerActiveCount: number;
  playerUnitIds: UnitId[]; // player units currently on field
  aiEnergy: number;
  aiMaxEnergy: number;
  aiBaseHealthPct: number; // health % of the AI's own base
  playerBaseHealthPct: number; // health % of the player's base (the AI's target)
}

/**
 * AI design notes (read before touching this file):
 *
 * The opponent is not a scripted spammer and not a minimax solver — it's a
 * weighted decision system, re-evaluated on a fixed cadence
 * (GameConfig.ai.decisionIntervalMs, tightening as difficulty rises). Each
 * tick it scores every unit config it has unlocked and can currently
 * afford, then deploys the best-scoring one (sometimes a second one too,
 * if it can afford a real combination). This gives four required
 * behaviors from one mechanism:
 *
 *  - "Counter the player": recently-seen player unit ids boost the score
 *    of any AI unit whose `strongAgainst` includes them. The lookback
 *    window is `scoutMemorySeconds`.
 *  - "Save energy": if nothing scores above a minimum bar, the AI simply
 *    does not spend — it banks energy for a bigger response instead of
 *    dumping cheap units on a timer.
 *  - "Avoid random spam": a per-unit "recently deployed" penalty
 *    discourages queuing the same unit back-to-back.
 *  - "Escalate difficulty / avoid randomness at high levels": a
 *    difficulty-scaled noise term is mixed into every score. At low
 *    difficulty the AI plays noisily (beatable, feels organic); at high
 *    difficulty the noise shrinks toward zero and it plays close to
 *    optimal.
 */
export class AIController {
  private readonly roster: UnitConfig[];
  private decisionAccumulatorMs = 0;
  private readonly decisionIntervalMs: number;
  private recentPlayerDeploys: { unitId: UnitId; atMs: number }[] = [];
  private recentAiDeploys: { unitId: UnitId; atMs: number }[] = [];
  private elapsedMs = 0;
  private unsubscribe: () => void;

  constructor(private readonly level: LevelConfig) {
    this.roster = UNIT_LIST.filter((u) => u.unlockLevel <= level.id);
    this.decisionIntervalMs = lerp(GameConfig.ai.decisionIntervalMs, GameConfig.ai.minDecisionIntervalMs, level.aiDifficulty);
    this.unsubscribe = bus.on('unit:deployed', (payload) => {
      if (payload.team === 'player') {
        this.recentPlayerDeploys.push({ unitId: payload.unitId, atMs: this.elapsedMs });
      }
    });
  }

  destroy(): void {
    this.unsubscribe();
  }

  /**
   * Advances the AI clock and, when the decision cadence elapses, returns
   * the unit(s) it wants to deploy this tick (already afforded against the
   * snapshot's energy — BattleScene is responsible for actually spending
   * energy and spawning, keeping this class Phaser-free and testable).
   */
  update(deltaMs: number, board: AIBoardSnapshot): UnitConfig[] {
    this.elapsedMs += deltaMs;
    this.pruneMemory();

    this.decisionAccumulatorMs += deltaMs;
    if (this.decisionAccumulatorMs < this.decisionIntervalMs) return [];
    this.decisionAccumulatorMs = 0;

    return this.decide(board);
  }

  private pruneMemory(): void {
    const windowMs = GameConfig.ai.scoutMemorySeconds * 1000;
    this.recentPlayerDeploys = this.recentPlayerDeploys.filter((d) => this.elapsedMs - d.atMs <= windowMs);
    this.recentAiDeploys = this.recentAiDeploys.filter((d) => this.elapsedMs - d.atMs <= windowMs * 1.5);
  }

  private decide(board: AIBoardSnapshot): UnitConfig[] {
    const affordable = this.roster.filter((u) => u.stats.energyCost <= board.aiEnergy);
    if (affordable.length === 0) return [];

    const noise = lerp(0.55, 0.05, this.level.aiDifficulty);
    const scored = affordable
      .map((unit) => ({ unit, score: this.scoreUnit(unit, board, noise) }))
      .sort((a, b) => b.score - a.score);

    // Danger override: own base under heavy pressure ignores "save energy" caution.
    const desperate = board.aiBaseHealthPct < 0.3;
    const minScoreBar = desperate ? -Infinity : lerp(0.15, -0.1, this.level.aiDifficulty);

    const picks: UnitConfig[] = [];
    let energyBudget = board.aiEnergy;

    const best = scored[0];
    if (!best || best.score < minScoreBar) return [];

    picks.push(best.unit);
    energyBudget -= best.unit.stats.energyCost;
    this.recentAiDeploys.push({ unitId: best.unit.id, atMs: this.elapsedMs });

    // "Use combinations": at higher difficulty, sometimes commit to a second
    // unit the same tick if it can genuinely be afforded and still scores well.
    const comboChance = lerp(0.05, 0.55, this.level.aiDifficulty);
    if (chance(comboChance)) {
      const second = scored.find((s) => s.unit.id !== best.unit.id && s.unit.stats.energyCost <= energyBudget && s.score > 0);
      if (second) {
        picks.push(second.unit);
        this.recentAiDeploys.push({ unitId: second.unit.id, atMs: this.elapsedMs });
      }
    }

    return picks;
  }

  private scoreUnit(unit: UnitConfig, board: AIBoardSnapshot, noise: number): number {
    let score = 0.4; // baseline viability

    // Counter-play: reward units strong against whatever the player has
    // recently fielded and is likely still alive.
    const playerIdsSeen = new Set(this.recentPlayerDeploys.map((d) => d.unitId));
    for (const id of unit.strongAgainst) {
      if (playerIdsSeen.has(id)) score += 0.35;
    }

    // Role pressure: if the player has committed a lot of units, prefer
    // AoE/tanky answers over another single-target unit.
    if (board.playerActiveCount >= 3 && (unit.splashRadius ?? 0) > 0) score += 0.25;

    // Economic sanity: don't dump the entire energy bar into one unit
    // unless the AI can afford it comfortably relative to its max.
    const costRatio = unit.stats.energyCost / board.aiMaxEnergy;
    score -= Math.max(0, costRatio - 0.5) * 0.5;

    // Winning-the-base pressure: if the AI is close to breaking the
    // player's base, favor high-damage/finisher units.
    if (board.playerBaseHealthPct < 0.3) score += unit.stats.damage / 80;

    // Defensive posture: if the AI's own base is low, favor tanky units.
    if (board.aiBaseHealthPct < 0.35) score += unit.stats.maxHealth / 600;

    // Anti-spam: penalize a unit deployed very recently by the AI itself.
    const recentSame = this.recentAiDeploys.filter((d) => d.unitId === unit.id).length;
    score -= recentSame * 0.2;

    // Difficulty-scaled randomness so low levels feel human and beatable.
    score += (Math.random() * 2 - 1) * noise;

    return score;
  }
}
