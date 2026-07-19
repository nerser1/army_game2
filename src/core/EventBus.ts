import type { GameEventMap, GameEventName } from './GameEvents';

type Listener<T> = (payload: T) => void;

/**
 * Minimal typed pub/sub bus. This is the single seam between Phaser
 * (imperative, frame-driven) and React (declarative, state-driven).
 * Both sides depend on this file and GameEvents.ts only — never on each
 * other's internals. That means the renderer can be swapped, the UI can be
 * rebuilt, and either side can be unit-tested in isolation.
 */
class EventBus {
  private listeners = new Map<GameEventName, Set<Listener<unknown>>>();

  on<K extends GameEventName>(event: K, listener: Listener<GameEventMap[K]>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener as Listener<unknown>);
    this.listeners.set(event, set);
    return () => this.off(event, listener);
  }

  off<K extends GameEventName>(event: K, listener: Listener<GameEventMap[K]>): void {
    this.listeners.get(event)?.delete(listener as Listener<unknown>);
  }

  emit<K extends GameEventName>(event: K, payload: GameEventMap[K]): void {
    this.listeners.get(event)?.forEach((listener) => (listener as Listener<GameEventMap[K]>)(payload));
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** App-wide singleton. Import `bus`, never instantiate EventBus directly. */
export const bus = new EventBus();
