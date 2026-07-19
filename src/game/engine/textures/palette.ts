/**
 * Visual identity in one place. Crimson Line has no external art pipeline —
 * every texture is generated procedurally at boot time (see TextureFactory).
 * Keeping the palette centralized is what makes that look intentional and
 * cohesive rather than "programmer art": every generator pulls from the
 * same small set of colors and gradients.
 */
export const Palette = {
  team: {
    player: { core: 0xff4d4d, glow: 0xff8a3d, dark: 0x7a1f1f },
    enemy: { core: 0x3ba7ff, glow: 0x7fdcff, dark: 0x1f3f7a }
  },
  sky: {
    top: 0x0b0e1a,
    bottom: 0x1c2440
  },
  mountains: 0x161a2c,
  midground: 0x1f2540,
  groundBase: 0x141a2e,
  groundLane: 0x1c2748,
  laneLine: 0x30407a,
  ui: {
    gold: 0xffd166,
    danger: 0xff4d4d,
    success: 0x4dff9e
  }
} as const;
