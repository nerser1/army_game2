import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import type { GamePhase } from '@/core/types';
import { bus } from '@/core/EventBus';
import { LocalStorageSaveService } from '@/services/SaveService';
import { ProgressionService } from '@/services/ProgressionService';
import { PhaserGameController } from '@/game/engine/PhaserGame';
import { AudioService } from '@/services/AudioService';

interface BattleResultPayload {
  levelId: number;
  coins: number;
  xp: number;
  durationSec: number;
}

interface GameContextValue {
  progression: ProgressionService;
  phaser: PhaserGameController | null;
  phase: GamePhase;
  setPhase: (phase: GamePhase) => void;
  currentLevelId: number;
  goToLevel: (levelId: number) => void;
  lastVictory: BattleResultPayload | null;
  lastDefeat: { levelId: number; durationSec: number } | null;
  progressVersion: number;
  previousPhase: GamePhase;
}

const GameContext = createContext<GameContextValue | null>(null);

export const useGame = (): GameContextValue => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
};

/** Re-renders whenever ProgressionService persists a change (coins, upgrades, unlocks). */
export const useProgress = () => {
  const { progression, progressVersion } = useGame();
  return { progress: progression.getProgress(), version: progressVersion };
};

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const progressionRef = useRef<ProgressionService>();
  if (!progressionRef.current) {
    progressionRef.current = new ProgressionService(new LocalStorageSaveService());
  }
  const progression = progressionRef.current;

  const [phaser, setPhaser] = useState<PhaserGameController | null>(null);
  const [phase, setPhaseState] = useState<GamePhase>('boot');
  const previousPhaseRef = useRef<GamePhase>('boot');
  const [previousPhase, setPreviousPhase] = useState<GamePhase>('home');
  const [currentLevelId, setCurrentLevelId] = useState(1);
  const [lastVictory, setLastVictory] = useState<BattleResultPayload | null>(null);
  const [lastDefeat, setLastDefeat] = useState<{ levelId: number; durationSec: number } | null>(null);
  const [progressVersion, setProgressVersion] = useState(0);

  useEffect(() => {
    const controller = new PhaserGameController('game-root', progression);
    setPhaser(controller);
    const t = window.setTimeout(() => setPhaseState('home'), 350);
    return () => {
      window.clearTimeout(t);
      controller.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const offSave = bus.on('save:updated', () => setProgressVersion((v) => v + 1));
    const offVictory = bus.on('battle:victory', (payload) => {
      setLastVictory(payload);
      setPhaseState('victory');
    });
    const offDefeat = bus.on('battle:defeat', (payload) => {
      setLastDefeat(payload);
      setPhaseState('defeat');
    });
    return () => {
      offSave();
      offVictory();
      offDefeat();
    };
  }, []);

  useEffect(() => {
    const s = progression.getProgress().settings;
    AudioService.setVolumes(s.sfxVolume, s.musicVolume);
  }, [progression, progressVersion]);

  const setPhase = useCallback(
    (next: GamePhase) => {
      setPreviousPhase(previousPhaseRef.current);
      previousPhaseRef.current = next;
      setPhaseState(next);
      bus.emit('phase:change', { phase: next });
    },
    []
  );

  const goToLevel = useCallback(
    (levelId: number) => {
      setCurrentLevelId(levelId);
      phaser?.startLevel(levelId);
      setPhase('battle');
    },
    [phaser, setPhase]
  );

  const value: GameContextValue = {
    progression,
    phaser,
    phase,
    setPhase,
    currentLevelId,
    goToLevel,
    lastVictory,
    lastDefeat,
    progressVersion,
    previousPhase
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};
