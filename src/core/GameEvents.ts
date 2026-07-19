import type { GamePhase, Team, UnitId } from './types';

/**
 * Typed event map for the app-wide EventBus. This is the ONLY contract
 * between the Phaser layer (src/game) and the React layer (src/ui).
 * Neither layer imports from the other directly — they only ever import
 * `bus` and this event map, which keeps rendering (Phaser) and screen/UI
 * state (React) fully decoupled and independently testable.
 */
export interface GameEventMap {
  'phase:change': { phase: GamePhase };

  'battle:ready': { levelId: number };
  'battle:start': { levelId: number };
  'battle:tick': { elapsedSec: number; timeLimitSec: number };
  'battle:victory': { levelId: number; coins: number; xp: number; durationSec: number };
  'battle:defeat': { levelId: number; durationSec: number };
  'battle:pause': undefined;
  'battle:resume': undefined;

  'energy:update': { team: Team; current: number; max: number };
  'base:health': { team: Team; current: number; max: number };

  'unit:deployRequest': { unitId: UnitId };
  'unit:deployed': { team: Team; unitId: UnitId; instanceId: string };
  'unit:died': { team: Team; unitId: UnitId; instanceId: string };
  'unit:ability': { team: Team; unitId: UnitId; instanceId: string };

  'combat:hit': { attackerTeam: Team; damage: number; crit: boolean; x: number; y: number };

  'economy:coinsChanged': { coins: number; delta: number };
  'economy:xpChanged': { xp: number; delta: number; leveledUp: boolean };

  'save:loaded': undefined;
  'save:updated': undefined;
}

export type GameEventName = keyof GameEventMap;
