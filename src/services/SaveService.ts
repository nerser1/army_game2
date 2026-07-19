import type { PlayerProgress } from '@/core/types';
import { GameConfig } from '@/config/GameConfig';
import { UnitId } from '@/core/types';

export const createDefaultProgress = (): PlayerProgress => ({
  coins: 150,
  xp: 0,
  playerLevel: 1,
  unlockedLevels: [1],
  completedLevels: [],
  unlockedUnits: [UnitId.BasicSoldier, UnitId.Archer, UnitId.Spearman],
  upgradeLevels: {},
  stats: {
    battlesPlayed: 0,
    battlesWon: 0,
    totalDamageDealt: 0,
    unitsDeployed: 0
  },
  settings: {
    musicVolume: 0.7,
    sfxVolume: 0.85,
    hapticsEnabled: true,
    reducedEffects: false
  }
});

/**
 * Storage-agnostic save contract. `LocalStorageSaveService` is today's
 * implementation; a future `CloudSaveService` (Firebase/PlayFab/custom
 * backend) implements the same interface and is a drop-in replacement —
 * nothing above this layer needs to change.
 */
export interface ISaveService {
  load(): PlayerProgress;
  save(progress: PlayerProgress): void;
  reset(): PlayerProgress;
}

export class LocalStorageSaveService implements ISaveService {
  private readonly key = GameConfig.storage.saveKey;

  load(): PlayerProgress {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw) as PlayerProgress;
      // Merge with defaults so new fields introduced in later versions are backfilled.
      return { ...createDefaultProgress(), ...parsed };
    } catch {
      return createDefaultProgress();
    }
  }

  save(progress: PlayerProgress): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(progress));
    } catch {
      // Storage may be unavailable (private browsing / quota). Fail silently —
      // gameplay continues in-memory for the session.
    }
  }

  reset(): PlayerProgress {
    const fresh = createDefaultProgress();
    this.save(fresh);
    return fresh;
  }
}
