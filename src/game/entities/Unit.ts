import Phaser from 'phaser';
import { AbilityId, type Team, type UnitConfig, type UnitStats } from '@/core/types';
import type { Combatant } from './Combatant';
import { bus } from '@/core/EventBus';
import { nextId } from '@/utils/id';
import { Palette } from '@/game/engine/textures/palette';

export type UnitAnimState = 'spawning' | 'walking' | 'attacking' | 'ability' | 'hit' | 'dead' | 'idle';

export interface UnitDeps {
  onDeath: (unit: Unit) => void;
  onAttack: (unit: Unit, target: Combatant) => void;
  onAbility: (unit: Unit) => void;
}

/**
 * A single deployed unit. Pooled — instances are reused across the whole
 * battle rather than created/destroyed per deploy (see UnitFactory /
 * ObjectPool). All animation is tween-driven against the composite texture
 * baked by TextureFactory: there are no sprite-sheet frames to manage,
 * which keeps memory and draw calls low on mobile while still covering
 * every required state (spawn, walk, attack, hit, crit, ability, death).
 */
export class Unit extends Phaser.GameObjects.Container implements Combatant {
  instanceId = '';
  team!: Team;
  config!: UnitConfig;
  stats!: UnitStats;
  unitId!: UnitConfig['id'];

  private health = 0;
  private maxHealth = 0;
  private abilityCooldownRemaining = 0;
  private abilityCooldownDuration = 1;
  private attackTimer = 0;
  private direction = 1; // +1 moves toward increasing Y (enemy team), -1 toward decreasing Y (player team)
  private animState: UnitAnimState = 'idle';
  private activeTween?: Phaser.Tweens.Tween;

  // Single-slot temporary buff (abilities like Rally Cry / Shield Wall / Charge).
  // One slot is a deliberate simplification: buffs are short and abilities are
  // on long cooldowns, so overlapping buffs on the same unit are rare enough
  // that a stack system would add complexity without a gameplay payoff.
  private buffDamageMult = 1;
  private buffArmorMult = 1;
  private buffSpeedMult = 1;
  private buffExpiresAtMs = 0;

  target: Combatant | null = null;
  deps!: UnitDeps;

  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly barBg: Phaser.GameObjects.Rectangle;
  private readonly barFill: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.sprite = scene.add.sprite(0, 0, '__DEFAULT');
    this.sprite.setOrigin(0.5, 1);
    this.barBg = scene.add.rectangle(0, -70, 34, 5, 0x0c0f1a, 0.85);
    this.barFill = scene.add.rectangle(-17, -70, 34, 3, 0x4dff9e).setOrigin(0, 0.5);
    this.add([this.sprite, this.barBg, this.barFill]);
    this.setSize(48, 70);
    scene.add.existing(this);
    this.setActive(false).setVisible(false);
  }

  spawn(opts: {
    instanceId?: string;
    team: Team;
    config: UnitConfig;
    stats: UnitStats;
    x: number;
    y: number;
    deps: UnitDeps;
    abilityCooldownMultiplier: number;
  }): void {
    this.instanceId = opts.instanceId ?? nextId('unit');
    this.team = opts.team;
    this.config = opts.config;
    this.unitId = opts.config.id;
    this.stats = opts.stats;
    this.deps = opts.deps;
    this.maxHealth = opts.stats.maxHealth;
    this.health = this.maxHealth;
    this.abilityCooldownDuration = opts.config.abilityCooldown * opts.abilityCooldownMultiplier;
    this.abilityCooldownRemaining = this.abilityCooldownDuration * 0.4;
    this.attackTimer = 0;
    this.target = null;
    this.direction = opts.team === 'player' ? -1 : 1;
    this.buffDamageMult = 1;
    this.buffArmorMult = 1;
    this.buffSpeedMult = 1;
    this.buffExpiresAtMs = 0;

    this.setPosition(opts.x, opts.y);
    this.sprite.setTexture(`unit_${opts.config.id}_${opts.team}`);
    this.sprite.setScale(0.001);
    this.sprite.clearTint();
    this.sprite.setAngle(0);
    this.updateHealthBar();
    this.barFill.fillColor = opts.team === 'player' ? Palette.team.player.core : Palette.team.enemy.core;

    this.setActive(true).setVisible(true).setAlpha(1);

    if (this.scene.renderer.type === Phaser.WEBGL) {
      this.sprite.postFX?.clear();
      this.sprite.postFX?.addGlow(opts.team === 'player' ? Palette.team.player.glow : Palette.team.enemy.glow, 0, 0, false, 0.2, 4);
    }

    this.playState('spawning');
  }

  release(): void {
    this.activeTween?.stop();
    this.setActive(false).setVisible(false);
    this.target = null;
  }

  get isAlive(): boolean {
    return this.active && this.health > 0;
  }

  get armor(): number {
    return this.getEffectiveArmor();
  }

  get healthPercent(): number {
    return this.health / this.maxHealth;
  }

  get maxHealthValue(): number {
    return this.maxHealth;
  }

  get range(): number {
    return this.stats.range;
  }

  get moveSpeed(): number {
    return this.stats.moveSpeed * this.buffSpeedMult;
  }

  getEffectiveDamage(): number {
    return this.stats.damage * this.buffDamageMult;
  }

  getEffectiveArmor(): number {
    return this.stats.armor * this.buffArmorMult;
  }

  heal(amount: number): void {
    if (!this.isAlive) return;
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.updateHealthBar();
  }

  applyTemporaryBuff(opts: { damageMult?: number; armorMult?: number; speedMult?: number; durationSec: number }): void {
    this.buffDamageMult = opts.damageMult ?? 1;
    this.buffArmorMult = opts.armorMult ?? 1;
    this.buffSpeedMult = opts.speedMult ?? 1;
    this.buffExpiresAtMs = this.scene.time.now + opts.durationSec * 1000;
  }

  private updateHealthBar(): void {
    this.barFill.width = 34 * Math.max(0, this.health / this.maxHealth);
  }

  takeDamage(amount: number, crit: boolean): void {
    if (!this.isAlive) return;
    this.health = Math.max(0, this.health - amount);
    this.updateHealthBar();
    bus.emit('combat:hit', { attackerTeam: this.team === 'player' ? 'enemy' : 'player', damage: amount, crit, x: this.x, y: this.y });

    if (this.health <= 0) {
      this.die();
      return;
    }
    this.playState('hit', crit);
  }

  private die(): void {
    this.playState('dead');
    bus.emit('unit:died', { team: this.team, unitId: this.config.id, instanceId: this.instanceId });
    this.deps.onDeath(this);
  }

  /** Called every frame by BattleScene. Movement + attack + ability timers. */
  step(deltaSec: number): void {
    if (!this.isAlive || this.animState === 'dead') return;

    this.abilityCooldownRemaining = Math.max(0, this.abilityCooldownRemaining - deltaSec);

    if (this.buffExpiresAtMs > 0 && this.scene.time.now > this.buffExpiresAtMs) {
      this.buffDamageMult = 1;
      this.buffArmorMult = 1;
      this.buffSpeedMult = 1;
      this.buffExpiresAtMs = 0;
    }

    if (this.target && !this.target.isAlive) {
      this.target = null;
    }

    const distanceToTarget = this.target ? Math.abs(this.target.y - this.y) : Infinity;
    const inRange = this.target !== null && distanceToTarget <= this.range + 6;

    if (inRange) {
      this.attackTimer -= deltaSec;
      if (this.animState !== 'attacking') this.playState('attacking');
      if (this.attackTimer <= 0 && this.target) {
        this.attackTimer = 1 / this.stats.attackSpeed;
        this.deps.onAttack(this, this.target);
        if (this.abilityCooldownRemaining <= 0 && this.config.ability !== AbilityId.None) {
          this.abilityCooldownRemaining = this.abilityCooldownDuration;
          this.playState('ability');
          this.deps.onAbility(this);
        }
      }
    } else {
      this.y += this.moveSpeed * this.direction * deltaSec;
      if (this.animState !== 'walking') this.playState('walking');
    }
  }

  private playState(next: UnitAnimState, crit = false): void {
    if (this.animState === 'dead' && next !== 'dead') return;
    this.animState = next;
    this.activeTween?.stop();
    const tweens = this.scene.tweens;

    switch (next) {
      case 'spawning':
        tweens.add({ targets: this.sprite, scale: { from: 0.001, to: 1 }, duration: 260, ease: 'Back.easeOut' });
        this.sprite.setAlpha(0);
        tweens.add({ targets: this.sprite, alpha: 1, duration: 180 });
        break;
      case 'walking':
        this.activeTween = tweens.add({
          targets: this.sprite,
          angle: { from: -2.5, to: 2.5 },
          duration: 220,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
        break;
      case 'attacking':
        this.activeTween = tweens.add({
          targets: this.sprite,
          scaleX: { from: 1, to: 1.12 },
          scaleY: { from: 1, to: 0.92 },
          duration: Math.max(90, (1 / this.stats.attackSpeed) * 250),
          yoyo: true,
          repeat: -1,
          ease: 'Quad.easeOut'
        });
        break;
      case 'hit':
        this.sprite.setTintFill(crit ? 0xffe066 : 0xffffff);
        tweens.add({
          targets: this.sprite,
          x: { from: -4, to: 0 },
          duration: 80,
          onComplete: () => this.sprite.clearTint()
        });
        if (crit) this.scene.cameras.main.shake(90, 0.004);
        break;
      case 'ability':
        this.sprite.setTintFill(0xffffff);
        tweens.add({
          targets: this.sprite,
          scale: { from: 1, to: 1.25 },
          duration: 140,
          yoyo: true,
          onComplete: () => this.sprite.clearTint()
        });
        bus.emit('unit:ability', { team: this.team, unitId: this.config.id, instanceId: this.instanceId });
        break;
      case 'dead':
        tweens.add({
          targets: this.sprite,
          angle: this.team === 'player' ? -90 : 90,
          alpha: 0,
          y: this.sprite.y + 10,
          duration: 380,
          ease: 'Quad.easeIn'
        });
        break;
      default:
        break;
    }
  }
}
