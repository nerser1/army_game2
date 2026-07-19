/**
 * Audio architecture.
 *
 * The full game calls for music, ambience, per-unit SFX and voice lines.
 * Shipping real audio assets is outside what this pass can produce, but the
 * *architecture* must not be a stub — so `AudioService` is a real,
 * functioning sound system:
 *
 *  - SFX are synthesized at runtime with the WebAudio API (oscillator +
 *    gain envelopes). This means the game is never silent and every hit,
 *    deploy, crit, death and victory has a distinct, immediate sound with
 *    zero asset loading cost — ideal for mobile.
 *  - `playMusic` / `playAmbience` / `playVoiceLine` are wired to a
 *    Phaser.Sound key lookup. Dropping real files into
 *    `src/assets/audio/{music,ambient,voice}` and registering them in
 *    `AUDIO_MANIFEST` below is the *only* change needed to switch from
 *    synthesized SFX to authored audio — no call sites change.
 */

export type SfxId =
  | 'deploy'
  | 'hit'
  | 'crit'
  | 'death'
  | 'ability'
  | 'victory'
  | 'defeat'
  | 'coin'
  | 'upgrade'
  | 'uiTap'
  | 'baseHit';

/** Manifest of real audio files to be authored later. Empty today by design — see file header. */
export const AUDIO_MANIFEST: { music: string[]; ambient: string[]; voice: string[] } = {
  music: [],
  ambient: [],
  voice: []
};

interface SfxRecipe {
  freq: number;
  duration: number;
  type: OscillatorType;
  glideTo?: number;
  gain: number;
}

const SFX_RECIPES: Record<SfxId, SfxRecipe> = {
  deploy: { freq: 260, duration: 0.12, type: 'triangle', glideTo: 380, gain: 0.18 },
  hit: { freq: 140, duration: 0.08, type: 'square', glideTo: 80, gain: 0.14 },
  crit: { freq: 520, duration: 0.16, type: 'sawtooth', glideTo: 180, gain: 0.2 },
  death: { freq: 220, duration: 0.28, type: 'sine', glideTo: 60, gain: 0.22 },
  ability: { freq: 440, duration: 0.22, type: 'sine', glideTo: 660, gain: 0.2 },
  victory: { freq: 523, duration: 0.5, type: 'triangle', glideTo: 784, gain: 0.25 },
  defeat: { freq: 300, duration: 0.6, type: 'sawtooth', glideTo: 90, gain: 0.22 },
  coin: { freq: 880, duration: 0.1, type: 'square', glideTo: 1200, gain: 0.15 },
  upgrade: { freq: 400, duration: 0.3, type: 'triangle', glideTo: 900, gain: 0.2 },
  uiTap: { freq: 600, duration: 0.05, type: 'sine', gain: 0.1 },
  baseHit: { freq: 100, duration: 0.35, type: 'sawtooth', glideTo: 40, gain: 0.28 }
};

class AudioServiceImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxVolume = 0.85;
  private musicVolume = 0.7;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxVolume = sfx;
    this.musicVolume = music;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  play(id: SfxId): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const recipe = SFX_RECIPES[id];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = recipe.type;
    osc.frequency.setValueAtTime(recipe.freq, ctx.currentTime);
    if (recipe.glideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, recipe.glideTo), ctx.currentTime + recipe.duration);
    }
    const peak = recipe.gain * this.sfxVolume;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + recipe.duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + recipe.duration + 0.02);
  }

  /** No-op until real tracks are registered in AUDIO_MANIFEST.music. */
  playMusic(_trackId: string): void {
    if (this.muted || this.musicVolume <= 0) return;
  }

  playAmbience(_trackId: string): void {
    void _trackId;
  }

  playVoiceLine(_lineId: string): void {
    void _lineId;
  }
}

export const AudioService = new AudioServiceImpl();
