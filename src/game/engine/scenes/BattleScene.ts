import Phaser from 'phaser';
import type { Team, UnitId } from '@/core/types';
import { GameConfig } from '@/config/GameConfig';
import { bus } from '@/core/EventBus';
import { UNITS } from '@/data/units.data';
import { LevelManager } from '@/game/managers/LevelManager';
import { ProgressionService } from '@/services/ProgressionService';
import { AudioService } from '@/services/AudioService';
import { Base } from '@/game/entities/Base';
import { UnitFactory } from '@/game/entities/UnitFactory';
import type { Unit, UnitDeps } from '@/game/entities/Unit';
import type { Combatant } from '@/game/entities/Combatant';
import { EnergySystem } from '@/game/systems/EnergySystem';
import { SpawnSystem } from '@/game/systems/SpawnSystem';
import { CombatSystem } from '@/game/systems/CombatSystem';
import { TargetingSystem } from '@/game/systems/TargetingSystem';
import { AbilitySystem } from '@/game/systems/AbilitySystem';
import { EffectsManager } from '@/game/effects/EffectsManager';
import { AIController, type AIBoardSnapshot } from '@/game/AI/AIController';
import { getAIEffectiveStats } from '@/game/AI/aiScaling';

interface BattleSceneData {
  levelId: number;
}

/**
 * The whole battle lives in this scene: it owns both bases, both energy
 * pools, the unit factory, the AI and the effects manager, and wires them
 * together every frame. React never reaches into any of this directly —
 * it only sends `unit:deployRequest` / `battle:pause` events in and
 * listens to `energy:update` / `base:health` / `battle:victory` etc. out.
 */
export class BattleScene extends Phaser.Scene {
  private levelId = 1;
  private progression!: ProgressionService;
  private playerBase!: Base;
  private enemyBase!: Base;
  private playerEnergy!: EnergySystem;
  private enemyEnergy!: EnergySystem;
  private unitFactory!: UnitFactory;
  private spawnSystem!: SpawnSystem;
  private effects!: EffectsManager;
  private ai!: AIController;
  private playerDeps!: UnitDeps;
  private enemyDeps!: UnitDeps;
  private elapsedSec = 0;
  private paused = false;
  private battleEnded = false;
  private unsubs: (() => void)[] = [];

  constructor() {
    super('BattleScene');
  }

  init(data: BattleSceneData): void {
    this.levelId = data.levelId;
    this.elapsedSec = 0;
    this.paused = false;
    this.battleEnded = false;
  }

  create(): void {
    const level = LevelManager.get(this.levelId);
    const { width, height, laneX, playerBaseY, enemyBaseY } = GameConfig.world;
    this.progression = this.registry.get('progression') as ProgressionService;

    this.add.image(width / 2, height / 2, 'bg_sky').setDepth(-100);
    this.add.image(width / 2, height / 2, 'bg_ground').setDepth(-70);
    this.add.image(width / 2, 90, 'bg_mountains').setDepth(-90).setAlpha(0.85);
    this.add.image(width / 2, 60, 'bg_midground').setDepth(-80).setAlpha(0.9);

    this.enemyBase = new Base(this, 'enemy', laneX, enemyBaseY, level.enemyBaseHealth);
    this.playerBase = new Base(this, 'player', laneX, playerBaseY, level.playerBaseHealth);
    this.enemyBase.setDepth(10);
    this.playerBase.setDepth(10);
    this.enemyBase.onDestroyed(() => this.endBattle(true));
    this.playerBase.onDestroyed(() => this.endBattle(false));

    const maxEnergyBonus = this.progression.getPlayerMaxEnergyBonus();
    const regenBonus = this.progression.getPlayerEnergyRegenBonus();
    this.playerEnergy = new EnergySystem(
      'player',
      level.playerStartingEnergy,
      level.playerMaxEnergy + maxEnergyBonus,
      level.playerEnergyRegenPerSec + regenBonus,
      true
    );
    this.enemyEnergy = new EnergySystem('enemy', level.aiStartingEnergy, level.aiMaxEnergy, level.aiEnergyRegenPerSec, false);

    this.unitFactory = new UnitFactory(this);
    this.spawnSystem = new SpawnSystem(this.unitFactory);
    this.effects = new EffectsManager(this);
    this.ai = new AIController(level);

    this.playerDeps = this.makeDeps('player');
    this.enemyDeps = this.makeDeps('enemy');

    this.unsubs = [
      bus.on('unit:deployRequest', (payload) => this.handlePlayerDeployRequest(payload.unitId)),
      bus.on('battle:pause', () => {
        this.paused = true;
      }),
      bus.on('battle:resume', () => {
        this.paused = false;
      })
    ];

    bus.emit('battle:ready', { levelId: this.levelId });
    bus.emit('battle:start', { levelId: this.levelId });
    bus.emit('energy:update', { team: 'player', current: this.playerEnergy.value, max: this.playerEnergy.maxValue });
    bus.emit('base:health', { team: 'player', current: level.playerBaseHealth, max: level.playerBaseHealth });
    bus.emit('base:health', { team: 'enemy', current: level.enemyBaseHealth, max: level.enemyBaseHealth });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private makeDeps(team: Team): UnitDeps {
    return {
      onDeath: (unit) => {
        this.effects.death(unit.x, unit.y, unit.team);
        AudioService.play('death');
        this.unitFactory.release(unit.team, unit);
      },
      onAttack: (unit, target) => this.resolveAttack(unit, target),
      onAbility: (unit) => {
        const allies = this.unitFactory.activeUnits(team);
        const enemies = this.unitFactory.activeUnits(team === 'player' ? 'enemy' : 'player');
        AbilitySystem.resolve(unit, { allies, enemies, effects: this.effects });
        AudioService.play('ability');
      }
    };
  }

  private resolveAttack(unit: Unit, target: Combatant): void {
    const result = CombatSystem.applyAttack(unit, target);
    this.effects.hit(target.x, target.y, unit.team, result.crit);
    this.effects.floatingNumber(target.x, target.y, result.damage, result.crit ? 'crit' : 'damage');
    AudioService.play(result.crit ? 'crit' : 'hit');
    if (target instanceof Base) AudioService.play('baseHit');
    if (unit.team === 'player') this.progression.recordDamageDealt(result.damage);
  }

  private handlePlayerDeployRequest(unitId: UnitId): void {
    if (this.battleEnded || this.paused) return;
    if (!this.progression.isUnitUnlocked(unitId)) return;

    const config = UNITS[unitId];
    const stats = this.progression.getEffectiveStats(config);
    const abilityMult = this.progression.getAbilityCooldownMultiplier();
    const unit = this.spawnSystem.tryDeploy('player', config, stats, this.playerEnergy, this.playerDeps, abilityMult);
    if (!unit) return;

    this.progression.recordUnitDeployed();
    bus.emit('unit:deployed', { team: 'player', unitId, instanceId: unit.instanceId });
    this.effects.deploy(unit.x, unit.y, 'player');
    AudioService.play('deploy');
  }

  override update(_time: number, delta: number): void {
    if (this.battleEnded || this.paused) return;

    // Clamp our own delta rather than trusting Phaser's internal smoothing/
    // focus-based clamping: this keeps gameplay timing correct even if a
    // frame gap is unusually large (tab backgrounded and resumed, a GC
    // pause, a slow device) without ever letting a single frame simulate
    // more than ~150ms of game time (which would look like teleporting
    // units or a base taking a hit "in the future").
    const deltaSec = Math.min(delta, 150) / 1000;
    this.elapsedSec += deltaSec;

    this.playerEnergy.update(deltaSec);
    this.enemyEnergy.update(deltaSec);

    const playerUnits = this.unitFactory.activeUnits('player');
    const enemyUnits = this.unitFactory.activeUnits('enemy');

    playerUnits.forEach((u) => {
      if (!u.target) u.target = TargetingSystem.findTarget(u, enemyUnits, this.enemyBase);
      u.step(deltaSec);
    });
    enemyUnits.forEach((u) => {
      if (!u.target) u.target = TargetingSystem.findTarget(u, playerUnits, this.playerBase);
      u.step(deltaSec);
    });

    const board: AIBoardSnapshot = {
      enemyActiveCount: enemyUnits.length,
      playerActiveCount: playerUnits.length,
      playerUnitIds: playerUnits.map((u) => u.unitId),
      aiEnergy: this.enemyEnergy.value,
      aiMaxEnergy: this.enemyEnergy.maxValue,
      aiBaseHealthPct: this.enemyBase.healthValue / this.enemyBase.maxHealth,
      playerBaseHealthPct: this.playerBase.healthValue / this.playerBase.maxHealth
    };
    const picks = this.ai.update(delta, board);
    const abilityMult = this.progression.getAbilityCooldownMultiplier();
    picks.forEach((config) => {
      const level = LevelManager.get(this.levelId);
      const stats = getAIEffectiveStats(config, level.aiDifficulty);
      const unit = this.spawnSystem.tryDeploy('enemy', config, stats, this.enemyEnergy, this.enemyDeps, abilityMult);
      if (unit) {
        bus.emit('unit:deployed', { team: 'enemy', unitId: config.id, instanceId: unit.instanceId });
        this.effects.deploy(unit.x, unit.y, 'enemy');
      }
    });

    bus.emit('battle:tick', { elapsedSec: this.elapsedSec, timeLimitSec: LevelManager.get(this.levelId).timeLimitSec });

    if (this.elapsedSec >= LevelManager.get(this.levelId).timeLimitSec) {
      const playerPct = this.playerBase.healthValue / this.playerBase.maxHealth;
      const enemyPct = this.enemyBase.healthValue / this.enemyBase.maxHealth;
      this.endBattle(playerPct > enemyPct);
    }
  }

  private endBattle(playerWon: boolean): void {
    if (this.battleEnded) return;
    this.battleEnded = true;
    this.ai.destroy();
    const level = LevelManager.get(this.levelId);
    const durationSec = this.elapsedSec;

    if (playerWon) {
      this.progression.completeLevel(this.levelId, level.rewardCoins, level.rewardXp);
      AudioService.play('victory');
      bus.emit('battle:victory', { levelId: this.levelId, coins: level.rewardCoins, xp: level.rewardXp, durationSec });
    } else {
      this.progression.recordBattleLoss();
      AudioService.play('defeat');
      bus.emit('battle:defeat', { levelId: this.levelId, durationSec });
    }
  }

  private cleanup(): void {
    this.unsubs.forEach((off) => off());
    this.unsubs = [];
    this.unitFactory?.releaseAll();
  }
}
