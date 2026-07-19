import type { Team } from '@/core/types';
import { bus } from '@/core/EventBus';
import { clamp } from '@/utils/math';

/**
 * One instance per side. The player and the AI run through the exact same
 * class and rules — no special-cased "AI energy" logic exists anywhere,
 * which is what makes the AI's economy feel fair rather than scripted.
 */
export class EnergySystem {
  private current: number;
  private max: number;
  private readonly regenPerSec: number;

  constructor(
    private readonly team: Team,
    startingEnergy: number,
    max: number,
    regenPerSec: number,
    private readonly emitEvents: boolean = false
  ) {
    this.current = startingEnergy;
    this.max = max;
    this.regenPerSec = regenPerSec;
  }

  update(deltaSec: number): void {
    const before = this.current;
    this.current = clamp(this.current + this.regenPerSec * deltaSec, 0, this.max);
    if (this.emitEvents && Math.abs(this.current - before) > 0.001) {
      bus.emit('energy:update', { team: this.team, current: this.current, max: this.max });
    }
  }

  get value(): number {
    return this.current;
  }

  get maxValue(): number {
    return this.max;
  }

  setMax(max: number): void {
    this.max = max;
    this.current = clamp(this.current, 0, this.max);
  }

  canAfford(cost: number): boolean {
    return this.current >= cost;
  }

  spend(cost: number): boolean {
    if (!this.canAfford(cost)) return false;
    this.current -= cost;
    if (this.emitEvents) bus.emit('energy:update', { team: this.team, current: this.current, max: this.max });
    return true;
  }
}
