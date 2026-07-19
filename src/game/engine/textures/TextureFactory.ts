import Phaser from 'phaser';
import { UnitId, type Team } from '@/core/types';
import { UNITS } from '@/data/units.data';
import { Palette } from './palette';
import { GameConfig } from '@/config/GameConfig';

const teamColor = (team: Team) => (team === 'player' ? Palette.team.player : Palette.team.enemy);

/**
 * Generates every texture the game uses, procedurally, at boot time.
 * There is no external art pipeline in this project — instead each unit,
 * background layer, base and particle is drawn with Phaser.Graphics using
 * a shared palette (see palette.ts) so the result reads as one consistent,
 * stylized, high-contrast visual identity rather than placeholder shapes.
 *
 * Runtime "juice" (glow, motion, hit flashes) is layered on top by the
 * entities and effects systems via tweens and postFX — this factory only
 * produces the static silhouettes.
 */
export class TextureFactory {
  static generateAll(scene: Phaser.Scene): void {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);

    TextureFactory.generateBackground(g);
    TextureFactory.generateBases(g);
    TextureFactory.generateParticles(g);
    TextureFactory.generateProjectiles(g);

    (['player', 'enemy'] as Team[]).forEach((team) => {
      Object.values(UNITS).forEach((unit) => TextureFactory.generateUnit(g, unit.id, team));
    });

    g.destroy();
  }

  // ---------------------------------------------------------------------
  // Background — layered parallax: sky gradient, mountains, midground, lane
  // ---------------------------------------------------------------------
  private static generateBackground(g: Phaser.GameObjects.Graphics): void {
    const { width, height } = GameConfig.world;

    g.clear();
    g.fillGradientStyle(Palette.sky.top, Palette.sky.top, Palette.sky.bottom, Palette.sky.bottom, 1);
    g.fillRect(0, 0, width, height);
    // Soft vertical light column behind the lane
    g.fillStyle(0x2c3766, 0.18);
    g.fillEllipse(width / 2, height * 0.4, width * 0.9, height * 0.9);
    g.generateTexture('bg_sky', width, height);

    g.clear();
    for (let i = 0; i < 7; i++) {
      const mx = (i / 6) * width;
      const mh = 90 + Math.sin(i * 1.7) * 30;
      g.fillStyle(Palette.mountains, 0.9);
      g.fillTriangle(mx - 110, 220, mx + 110, 220, mx, 220 - mh);
    }
    g.generateTexture('bg_mountains', width, 260);

    g.clear();
    for (let i = 0; i < 9; i++) {
      const mx = (i / 8) * width;
      const mh = 60 + Math.cos(i * 2.1) * 22;
      g.fillStyle(Palette.midground, 0.95);
      g.fillTriangle(mx - 90, 170, mx + 90, 170, mx, 170 - mh);
    }
    g.generateTexture('bg_midground', width, 200);

    // Ground / lane — spans the full vertical playfield since units march its entire length.
    g.clear();
    g.fillStyle(Palette.groundBase, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(Palette.groundLane, 1);
    g.fillRoundedRect(width / 2 - 130, 0, 260, height, 0);
    g.lineStyle(2, Palette.laneLine, 0.35);
    for (let y = 10; y < height; y += 26) {
      g.lineBetween(width / 2 - 130, y, width / 2 + 130, y);
    }
    g.lineStyle(3, Palette.laneLine, 0.7);
    g.lineBetween(width / 2 - 130, 0, width / 2 - 130, height);
    g.lineBetween(width / 2 + 130, 0, width / 2 + 130, height);
    g.generateTexture('bg_ground', width, height);
  }

  // ---------------------------------------------------------------------
  // Bases — glowing crystal towers, tinted per team
  // ---------------------------------------------------------------------
  private static generateBases(g: Phaser.GameObjects.Graphics): void {
    (['player', 'enemy'] as Team[]).forEach((team) => {
      const c = teamColor(team);
      const w = 170;
      const h = 240;
      g.clear();

      // Base platform
      g.fillStyle(0x20263f, 1);
      g.fillRoundedRect(10, h - 60, w - 20, 50, 10);
      g.lineStyle(3, c.dark, 1);
      g.strokeRoundedRect(10, h - 60, w - 20, 50, 10);

      // Tower body
      g.fillGradientStyle(c.dark, c.dark, 0x0c0f1a, 0x0c0f1a, 1);
      g.fillRoundedRect(35, 50, w - 70, h - 100, 14);
      g.lineStyle(3, c.core, 0.9);
      g.strokeRoundedRect(35, 50, w - 70, h - 100, 14);

      // Banner
      g.fillStyle(c.core, 0.9);
      g.fillTriangle(w / 2 - 18, 30, w / 2 + 18, 30, w / 2, 60);
      g.fillRect(w / 2 - 3, 6, 6, 40);

      // Crystal core (pulsed via tween at runtime)
      g.fillStyle(c.glow, 0.95);
      g.fillCircle(w / 2, 40, 16);
      g.lineStyle(4, c.core, 0.6);
      g.strokeCircle(w / 2, 40, 22);

      g.generateTexture(`base_${team}`, w, h);
    });
  }

  // ---------------------------------------------------------------------
  // Particles — tiny reusable shapes for the ParticleManager
  // ---------------------------------------------------------------------
  private static generateParticles(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 8);
    g.generateTexture('particle_dot', 16, 16);

    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(6, 0, 12, 16, 0, 16);
    g.generateTexture('particle_shard', 12, 16);

    g.clear();
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(14, 14, 14);
    g.generateTexture('particle_smoke', 28, 28);

    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 4, 16);
    g.generateTexture('particle_spark', 4, 16);
  }

  private static generateProjectiles(g: Phaser.GameObjects.Graphics): void {
    g.clear();
    g.fillStyle(0xfff2c8, 1);
    g.fillRect(0, 0, 18, 3);
    g.fillStyle(0xffe066, 1);
    g.fillTriangle(18, -3, 18, 6, 24, 1.5);
    g.generateTexture('proj_arrow', 24, 6);

    g.clear();
    g.fillGradientStyle(0xffffff, 0xb388ff, 0xb388ff, 0x6b3fd6, 1);
    g.fillCircle(10, 10, 10);
    g.generateTexture('proj_fireball', 20, 20);
  }

  // ---------------------------------------------------------------------
  // Units — one composite silhouette per unit per team
  // ---------------------------------------------------------------------
  private static generateUnit(g: Phaser.GameObjects.Graphics, id: UnitId, team: Team): void {
    const unit = UNITS[id];
    const c = teamColor(team);
    const body = unit.color;
    const size = id === UnitId.Giant ? 140 : 96;
    g.clear();

    const cx = size / 2;
    const groundY = size - 14;

    // Contact shadow
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(cx, groundY + 6, size * 0.32, 8);

    switch (id) {
      case UnitId.BasicSoldier:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 22, torsoH: 30, head: 11, weapon: 'sword' });
        break;
      case UnitId.HeavySoldier:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 32, torsoH: 34, head: 12, weapon: 'shield' });
        break;
      case UnitId.Archer:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 16, torsoH: 30, head: 10, weapon: 'bow' });
        break;
      case UnitId.Spearman:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 18, torsoH: 30, head: 10, weapon: 'spear' });
        break;
      case UnitId.Knight:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 26, torsoH: 32, head: 12, weapon: 'greatsword' });
        break;
      case UnitId.Assassin:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 14, torsoH: 26, head: 9, weapon: 'daggers' });
        break;
      case UnitId.Commander:
        TextureFactory.drawHumanoid(g, cx, groundY, body, c.core, { torso: 24, torsoH: 32, head: 12, weapon: 'banner' });
        break;
      case UnitId.Mage:
        TextureFactory.drawCaster(g, cx, groundY, body, c.core, c.glow, false);
        break;
      case UnitId.Healer:
        TextureFactory.drawCaster(g, cx, groundY, body, c.core, 0x7dffb0, true);
        break;
      case UnitId.Giant:
        TextureFactory.drawGiant(g, cx, groundY, body, c.core);
        break;
    }

    g.generateTexture(`unit_${id}_${team}`, size, size);
  }

  private static drawHumanoid(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    groundY: number,
    bodyColor: number,
    rim: number,
    opts: { torso: number; torsoH: number; head: number; weapon: 'sword' | 'shield' | 'bow' | 'spear' | 'greatsword' | 'daggers' | 'banner' }
  ): void {
    const legY = groundY - 10;
    const torsoTop = legY - opts.torsoH;
    const headY = torsoTop - opts.head - 2;

    // Legs
    g.fillStyle(0x1c1f2c, 1);
    g.fillRoundedRect(cx - opts.torso * 0.35, legY - 4, 8, 14, 3);
    g.fillRoundedRect(cx + opts.torso * 0.05, legY - 4, 8, 14, 3);

    // Torso (gradient shaded)
    g.fillGradientStyle(bodyColor, bodyColor, 0x14161f, 0x14161f, 1);
    g.fillRoundedRect(cx - opts.torso / 2, torsoTop, opts.torso, opts.torsoH, 6);
    g.lineStyle(2.5, rim, 0.9);
    g.strokeRoundedRect(cx - opts.torso / 2, torsoTop, opts.torso, opts.torsoH, 6);

    // Head
    g.fillStyle(0xf1d8b8, 1);
    g.fillCircle(cx, headY, opts.head);
    g.lineStyle(2, rim, 0.9);
    g.strokeCircle(cx, headY, opts.head);
    g.fillStyle(bodyColor, 1);
    g.fillRect(cx - opts.head, headY - opts.head, opts.head * 2, opts.head * 0.7);

    // Weapon / accessory silhouette
    g.lineStyle(3, 0xd8d8e0, 1);
    switch (opts.weapon) {
      case 'sword':
        g.lineBetween(cx + opts.torso / 2, torsoTop + 6, cx + opts.torso / 2 + 16, torsoTop - 10);
        break;
      case 'greatsword':
        g.lineStyle(4, 0xe8e8f4, 1);
        g.lineBetween(cx + opts.torso / 2 - 2, torsoTop - 4, cx + opts.torso / 2 + 22, torsoTop - 32);
        break;
      case 'spear':
        g.lineStyle(3, 0xd8b878, 1);
        g.lineBetween(cx - 6, torsoTop - 30, cx + opts.torso / 2 + 26, torsoTop + 14);
        g.fillStyle(0xe8e8f4, 1);
        g.fillTriangle(cx + opts.torso / 2 + 20, torsoTop + 8, cx + opts.torso / 2 + 32, torsoTop + 14, cx + opts.torso / 2 + 20, torsoTop + 20);
        break;
      case 'bow':
        g.lineStyle(3, 0xd8b878, 1);
        g.beginPath();
        g.arc(cx + opts.torso / 2 + 4, torsoTop + opts.torsoH / 2, 16, Phaser.Math.DegToRad(-70), Phaser.Math.DegToRad(70));
        g.strokePath();
        break;
      case 'shield':
        g.fillGradientStyle(rim, rim, 0x0c0f1a, 0x0c0f1a, 1);
        g.fillRoundedRect(cx - opts.torso / 2 - 14, torsoTop + 2, 12, opts.torsoH - 4, 4);
        g.lineStyle(2, 0xe8e8f4, 0.9);
        g.strokeRoundedRect(cx - opts.torso / 2 - 14, torsoTop + 2, 12, opts.torsoH - 4, 4);
        break;
      case 'daggers':
        g.lineStyle(2.5, 0xe8e8f4, 1);
        g.lineBetween(cx + opts.torso / 2, torsoTop + 4, cx + opts.torso / 2 + 12, torsoTop - 6);
        g.lineBetween(cx - opts.torso / 2, torsoTop + 4, cx - opts.torso / 2 - 12, torsoTop - 6);
        break;
      case 'banner':
        g.lineStyle(3, 0xd8b878, 1);
        g.lineBetween(cx + opts.torso / 2 + 4, torsoTop - 26, cx + opts.torso / 2 + 4, torsoTop + 14);
        g.fillStyle(rim, 0.95);
        g.fillTriangle(
          cx + opts.torso / 2 + 4,
          torsoTop - 26,
          cx + opts.torso / 2 + 24,
          torsoTop - 18,
          cx + opts.torso / 2 + 4,
          torsoTop - 8
        );
        break;
    }
  }

  private static drawCaster(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    groundY: number,
    bodyColor: number,
    rim: number,
    orbColor: number,
    isHealer: boolean
  ): void {
    const robeTop = groundY - 44;
    const headY = robeTop - 14;

    // Robe (wide taper)
    g.fillGradientStyle(bodyColor, bodyColor, 0x14161f, 0x14161f, 1);
    g.fillTriangle(cx - 22, groundY - 4, cx + 22, groundY - 4, cx, robeTop);
    g.lineStyle(2.5, rim, 0.9);
    g.strokeTriangle(cx - 22, groundY - 4, cx + 22, groundY - 4, cx, robeTop);

    // Head + hood
    g.fillStyle(0xf1d8b8, 1);
    g.fillCircle(cx, headY, 9);
    g.fillStyle(bodyColor, 1);
    g.fillTriangle(cx - 12, headY - 2, cx + 12, headY - 2, cx, headY - 20);
    g.lineStyle(2, rim, 0.9);
    g.strokeTriangle(cx - 12, headY - 2, cx + 12, headY - 2, cx, headY - 20);

    // Staff
    g.lineStyle(3, 0xd8b878, 1);
    g.lineBetween(cx + 16, groundY, cx + 22, robeTop - 26);

    // Orb / icon
    g.fillStyle(orbColor, 1);
    g.fillCircle(cx + 22, robeTop - 30, 7);
    g.lineStyle(2, orbColor, 0.6);
    g.strokeCircle(cx + 22, robeTop - 30, 11);

    if (isHealer) {
      g.fillStyle(0xffffff, 0.9);
      g.fillRect(cx - 2, robeTop + 6, 4, 14);
      g.fillRect(cx - 7, robeTop + 11, 14, 4);
    }
  }

  private static drawGiant(g: Phaser.GameObjects.Graphics, cx: number, groundY: number, bodyColor: number, rim: number): void {
    const legY = groundY - 16;
    const torsoTop = legY - 60;
    const headY = torsoTop - 18;

    g.fillStyle(0x14161f, 1);
    g.fillRoundedRect(cx - 30, legY - 6, 20, 22, 5);
    g.fillRoundedRect(cx + 10, legY - 6, 20, 22, 5);

    g.fillGradientStyle(bodyColor, bodyColor, 0x0c0f1a, 0x0c0f1a, 1);
    g.fillRoundedRect(cx - 42, torsoTop, 84, 60, 12);
    g.lineStyle(4, rim, 0.9);
    g.strokeRoundedRect(cx - 42, torsoTop, 84, 60, 12);

    // Shoulders / fists
    g.fillStyle(bodyColor, 1);
    g.fillCircle(cx - 46, torsoTop + 14, 16);
    g.fillCircle(cx + 46, torsoTop + 14, 16);
    g.lineStyle(3, rim, 0.9);
    g.strokeCircle(cx - 46, torsoTop + 14, 16);
    g.strokeCircle(cx + 46, torsoTop + 14, 16);
    g.fillStyle(rim, 0.9);
    g.fillCircle(cx - 46, torsoTop + 14, 5);
    g.fillCircle(cx + 46, torsoTop + 14, 5);

    // Head
    g.fillStyle(0x2a2d3c, 1);
    g.fillRoundedRect(cx - 14, headY - 14, 28, 20, 6);
    g.lineStyle(3, rim, 1);
    g.strokeRoundedRect(cx - 14, headY - 14, 28, 20, 6);
    g.fillStyle(rim, 1);
    g.fillRect(cx - 9, headY - 6, 6, 4);
    g.fillRect(cx + 3, headY - 6, 6, 4);
  }
}
