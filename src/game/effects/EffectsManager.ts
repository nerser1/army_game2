import Phaser from 'phaser';
import type { Team } from '@/core/types';
import { Palette } from '@/game/engine/textures/palette';
import { ObjectPool } from '@/game/systems/ObjectPool';
import { GameConfig } from '@/config/GameConfig';

/**
 * All "game feel" juice lives here: hit sparks, death bursts, ability
 * glows, deploy poofs, floating damage numbers and camera shake. Kept as
 * one manager (rather than scattering `scene.add.particles` calls through
 * Unit/Base) so every visual effect pulls from the same pooled emitters —
 * critical for staying at 60fps when a battle has a dozen units trading
 * hits every second.
 */
export class EffectsManager {
  private readonly sparkEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly smokeEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly shardEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly dotEmitter: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly textPool: ObjectPool<Phaser.GameObjects.Text>;

  constructor(private readonly scene: Phaser.Scene) {
    this.sparkEmitter = scene.add.particles(0, 0, 'particle_spark', {
      lifespan: 260,
      speed: { min: 60, max: 160 },
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false
    });
    this.dotEmitter = scene.add.particles(0, 0, 'particle_dot', {
      lifespan: 340,
      speed: { min: 30, max: 110 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false
    });
    this.smokeEmitter = scene.add.particles(0, 0, 'particle_smoke', {
      lifespan: 480,
      speed: { min: 10, max: 40 },
      scale: { start: 0.4, end: 1.1 },
      alpha: { start: 0.5, end: 0 },
      emitting: false
    });
    this.shardEmitter = scene.add.particles(0, 0, 'particle_shard', {
      lifespan: 380,
      speed: { min: 80, max: 220 },
      gravityY: 260,
      rotate: { min: 0, max: 360 },
      scale: { start: 1, end: 0.4 },
      alpha: { start: 1, end: 0 },
      emitting: false
    });

    this.sparkEmitter.setDepth(50);
    this.dotEmitter.setDepth(50);
    this.smokeEmitter.setDepth(49);
    this.shardEmitter.setDepth(51);

    this.textPool = new ObjectPool<Phaser.GameObjects.Text>(
      () =>
        scene.add
          .text(0, 0, '', { fontFamily: 'Rajdhani, sans-serif', fontSize: '22px', fontStyle: '700', color: '#ffffff' })
          .setOrigin(0.5)
          .setDepth(60)
          .setVisible(false),
      (t) => t.setVisible(true).setActive(true),
      (t) => t.setVisible(false).setActive(false),
      16
    );
  }

  hit(x: number, y: number, team: Team, crit: boolean): void {
    const color = team === 'player' ? Palette.team.enemy.core : Palette.team.player.core;
    this.sparkEmitter.setParticleTint(color);
    this.sparkEmitter.explode(crit ? 14 : 6, x, y);
    if (crit) {
      this.scene.cameras.main.shake(GameConfig.camera.shakeDurationMs, GameConfig.camera.shakeIntensity);
    }
  }

  death(x: number, y: number, team: Team): void {
    const color = team === 'player' ? Palette.team.player.core : Palette.team.enemy.core;
    this.shardEmitter.setParticleTint(color);
    this.shardEmitter.explode(10, x, y);
    this.smokeEmitter.explode(4, x, y);
  }

  ability(x: number, y: number, color: number): void {
    this.dotEmitter.setParticleTint(color);
    this.dotEmitter.explode(18, x, y);
  }

  deploy(x: number, y: number, team: Team): void {
    const color = team === 'player' ? Palette.team.player.glow : Palette.team.enemy.glow;
    this.dotEmitter.setParticleTint(color);
    this.dotEmitter.explode(10, x, y);
  }

  reward(x: number, y: number): void {
    this.dotEmitter.setParticleTint(Palette.ui.gold);
    this.dotEmitter.explode(26, x, y);
  }

  floatingNumber(x: number, y: number, value: number | string, kind: 'damage' | 'crit' | 'heal' = 'damage'): void {
    const text = this.textPool.acquire();
    const colors: Record<typeof kind, string> = {
      damage: '#ffffff',
      crit: '#ffe066',
      heal: '#7dffb0'
    };
    text.setText(typeof value === 'number' ? `-${value}` : value);
    text.setColor(colors[kind]);
    text.setFontSize(kind === 'crit' ? 28 : 20);
    text.setPosition(x + Phaser.Math.Between(-8, 8), y - 20);
    text.setAlpha(1);
    text.setScale(kind === 'crit' ? 1.2 : 1);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 46,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => this.textPool.release(text)
    });
  }

  screenShake(durationMs: number = GameConfig.camera.shakeDurationMs, intensity: number = GameConfig.camera.shakeIntensity): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }
}
