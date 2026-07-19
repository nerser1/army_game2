import { useEffect, useState } from 'react';
import { bus } from '@/core/EventBus';

export interface BattleHudState {
  playerEnergy: { current: number; max: number };
  enemyEnergy: { current: number; max: number };
  playerBase: { current: number; max: number };
  enemyBase: { current: number; max: number };
  elapsedSec: number;
  timeLimitSec: number;
}

const initial: BattleHudState = {
  playerEnergy: { current: 0, max: 10 },
  enemyEnergy: { current: 0, max: 10 },
  playerBase: { current: 1, max: 1 },
  enemyBase: { current: 1, max: 1 },
  elapsedSec: 0,
  timeLimitSec: 180
};

/** Subscribes the HUD to the exact same events BattleScene emits — no polling, no direct Phaser access. */
export const useBattleState = (): BattleHudState => {
  const [state, setState] = useState<BattleHudState>(initial);

  useEffect(() => {
    const offEnergy = bus.on('energy:update', (payload) => {
      setState((s) => ({ ...s, [payload.team === 'player' ? 'playerEnergy' : 'enemyEnergy']: { current: payload.current, max: payload.max } }));
    });
    const offHealth = bus.on('base:health', (payload) => {
      setState((s) => ({ ...s, [payload.team === 'player' ? 'playerBase' : 'enemyBase']: { current: payload.current, max: payload.max } }));
    });
    const offTick = bus.on('battle:tick', (payload) => {
      setState((s) => ({ ...s, elapsedSec: payload.elapsedSec, timeLimitSec: payload.timeLimitSec }));
    });
    return () => {
      offEnergy();
      offHealth();
      offTick();
    };
  }, []);

  return state;
};
