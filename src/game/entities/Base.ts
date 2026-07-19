import Phaser from 'phaser';
import type { Team } from '@/core/types';
import type { Combatant } from './Combatant';
import { bus } from '@/core/EventBus';
import { Palette } from '@/game/engine/textures/palette';

/**
 * The structure each side is defending. Simple by design (no unit-like
 * animation state machine needed) but still fully "alive": idle pulse,
 * hit shake, damage flash and a destruction sequence.
 */
export class Base extends Phaser.GameObjects.Container implements Combatant {
  readonly team: Team;
  readonly unitId = undefined;
  maxHealth: number;
  private health: number;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly barBg: Phaser.GameObjects.Rectangle;
  private readonly barFill: Phaser.GameObjects.Rectangle;
  private destroyedCallback?: () => void;

  constructor(scene: Phaser.Scene, team: Team, x: number, y: number, maxHealth: number) {
    super(scene, x, y);
    this.team = team;
    this.maxHealth = maxHealth;
    this.health = maxHealth;

    this.sprite = scene.add.sprite(0, 0, `base_${team}`);
    this.sprite.setOrigin(0.5, 1);
    this.add(this.sprite);

    const barWidth = 130;
    this.barBg = scene.add.rectangle(0, -this.sprite.displayHeight - 16, barWidth, 10, 0x0c0f1a, 0.85).setStrokeStyle(1, 0x2c3350);
    this.barFill = scene.add.rectangle(
      -barWidth / 2,
      -this.sprite.displayHeight - 16,
      barWidth,
      6,
      team === 'player' ? Palette.team.player.core : Palette.team.enemy.core
    ).setOrigin(0, 0.5);
    this.add([this.barBg, this.barFill]);

    scene.add.existing(this);

    scene.tweens.add({
      targets: this.sprite,
      scale: { from: 1, to: 1.02 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    if (scene.renderer.type === Phaser.WEBGL) {
      this.sprite.postFX?.addGlow(team === 'player' ? Palette.team.player.core : Palette.team.enemy.core, 0, 0, false, 0.15, 6);
    }
  }

  get armor(): number {
    return 0;
  }

  get isAlive(): boolean {
    return this.health > 0;
  }

  get healthValue(): number {
    return this.health;
  }

  onDestroyed(cb: () => void): void {
    this.destroyedCallback = cb;
  }

  takeDamage(amount: number): void {
    if (!this.isAlive) return;
    this.health = Math.max(0, this.health - amount);
    bus.emit('base:health', { team: this.team, current: this.health, max: this.maxHealth });

    const width = 130;
    this.barFill.width = width * (this.health / this.maxHealth);

    this.scene.cameras.main.shake(140, 0.008);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => this.sprite.clearTint());

    if (this.health <= 0) {
      this.destroyedCallback?.();
    }
  }

  reset(maxHealth: number): void {
    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.barFill.width = 130;
    this.sprite.clearTint();
  }
}
