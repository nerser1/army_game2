import Phaser from 'phaser';
import { TextureFactory } from '@/game/engine/textures/TextureFactory';

/**
 * Generates every texture the game needs (see TextureFactory) once, up
 * front. Because there are no external image files to fetch, "loading" is
 * just a couple of synchronous draw calls — the game is playable within a
 * frame or two of boot, which matters a lot on mobile networks.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  create(): void {
    TextureFactory.generateAll(this);
    // BattleScene is started on demand by PhaserGameController when the
    // player enters a level — nothing to do here once textures exist.
  }
}
