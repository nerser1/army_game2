import type { LevelConfig } from '@/core/types';
import { LEVELS, getLevel } from '@/data/levels.data';

/**
 * Thin accessor over the level table. Exists so nothing outside this file
 * needs to know levels are an in-memory array — swapping to a remote
 * config service later (for post-launch content drops) only changes this
 * file's implementation, not any call site.
 */
export class LevelManager {
  static all(): LevelConfig[] {
    return LEVELS;
  }

  static get(id: number): LevelConfig {
    const level = getLevel(id);
    if (!level) throw new Error(`Unknown level id: ${id}`);
    return level;
  }

  static next(id: number): LevelConfig | undefined {
    return getLevel(id + 1);
  }

  static isLast(id: number): boolean {
    return id >= LEVELS.length;
  }
}
