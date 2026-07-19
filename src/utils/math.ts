export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * clamp(t, 0, 1);

export const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

export const chance = (probability: number): boolean => Math.random() < probability;

export const distance = (x1: number, y1: number, x2: number, y2: number): number => Math.hypot(x2 - x1, y2 - y1);
