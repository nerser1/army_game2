let counter = 0;

/** Cheap, collision-free-enough id generator for pooled game objects (no crypto needed on the hot path). */
export const nextId = (prefix: string): string => `${prefix}_${Date.now().toString(36)}_${(counter++).toString(36)}`;
