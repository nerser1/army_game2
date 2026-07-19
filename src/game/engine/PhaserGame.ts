import Phaser from 'phaser';
import { GameConfig } from '@/config/GameConfig';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { BattleScene } from './scenes/BattleScene';
import type { ProgressionService } from '@/services/ProgressionService';

/**
 * Owns the single Phaser.Game instance for the whole session. Created once
 * when the React app mounts and kept alive for the lifetime of the tab —
 * re-creating a WebGL context every time the player enters a battle would
 * be slow and would defeat texture caching. Instead, React shows/hides the
 * canvas's parent element and asks this controller to start/stop
 * BattleScene as the player navigates between screens.
 */
export class PhaserGameController {
  private readonly game: Phaser.Game;
  private readonly handleWindowFocus = () => this.game.events.emit(Phaser.Core.Events.FOCUS);
  private readonly handleVisibilityChange = () => {
    if (!document.hidden) this.game.events.emit(Phaser.Core.Events.FOCUS);
  };

  constructor(parentId: string, progression: ProgressionService) {
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: parentId,
      width: GameConfig.world.width,
      height: GameConfig.world.height,
      backgroundColor: '#0b0e1a',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      // smoothStep intentionally disabled: Phaser's default delta-smoothing
      // clamps every frame's delta to ~1 target-frame-worth of time whenever
      // it believes the window is out of focus (see TimeStep.smoothDelta).
      // That focus signal is unreliable in some embedding contexts (PWA
      // resume, in-app webviews, automated browsers), which would silently
      // run the whole simulation in slow motion. BattleScene clamps its own
      // delta instead (see BattleScene.update), so we don't need Phaser's.
      fps: { target: GameConfig.fps.target, min: 20, smoothStep: false },
      render: {
        antialias: true,
        powerPreference: 'high-performance',
        roundPixels: true
      },
      scene: [BootScene, PreloadScene, BattleScene]
    });

    this.game.registry.set('progression', progression);

    // Some embedding contexts (PWA resume from background, webviews, and —
    // notably — automated/headless browsers) never fire the window `focus`
    // event Phaser's own VisibilityHandler expects, which leaves its
    // internal clock permanently in a throttled "blurred" state and the
    // whole simulation appears frozen. Re-asserting focus whenever the tab
    // is actually visible is a cheap, safe no-op in the normal case and a
    // hard guarantee against a stuck game loop in the edge cases.
    window.addEventListener('focus', this.handleWindowFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.handleWindowFocus();
  }

  startLevel(levelId: number): void {
    if (this.game.scene.isActive('BattleScene') || this.game.scene.isPaused('BattleScene')) {
      this.game.scene.stop('BattleScene');
    }
    this.game.scene.start('BattleScene', { levelId });
  }

  stopBattle(): void {
    if (this.game.scene.getScene('BattleScene')?.scene.isActive()) {
      this.game.scene.stop('BattleScene');
    }
  }

  get instance(): Phaser.Game {
    return this.game;
  }

  destroy(): void {
    window.removeEventListener('focus', this.handleWindowFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.game.destroy(true);
  }
}
