/**
 * Generic object pool. Mobile 60fps is a garbage-collection budget problem
 * as much as a CPU one — units, projectiles and particles are created and
 * destroyed constantly during a battle, and allocating fresh objects (and
 * fresh Phaser GameObjects) for each one causes GC pauses that show up as
 * frame drops. Every high-churn object in the game is pooled through this
 * class instead of being `new`'d and destroyed directly.
 */
export class ObjectPool<T> {
  private readonly available: T[] = [];
  private readonly active = new Set<T>();

  constructor(
    private readonly factory: () => T,
    private readonly onAcquire: (item: T) => void,
    private readonly onRelease: (item: T) => void,
    prewarm = 0
  ) {
    for (let i = 0; i < prewarm; i++) {
      this.available.push(this.factory());
    }
  }

  acquire(): T {
    const item = this.available.pop() ?? this.factory();
    this.active.add(item);
    this.onAcquire(item);
    return item;
  }

  release(item: T): void {
    if (!this.active.has(item)) return;
    this.active.delete(item);
    this.onRelease(item);
    this.available.push(item);
  }

  releaseAll(): void {
    Array.from(this.active).forEach((item) => this.release(item));
  }

  get activeCount(): number {
    return this.active.size;
  }

  get pooledCount(): number {
    return this.available.length;
  }

  forEachActive(fn: (item: T) => void): void {
    this.active.forEach(fn);
  }
}
