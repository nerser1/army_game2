import Phaser from 'phaser';

/** Minimal entry scene — configures renderer-level concerns then hands off to PreloadScene. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    this.scale.refresh();
    this.scene.start('PreloadScene');
  }
}
