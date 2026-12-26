/** Small seeded generator so an item always paints and behaves the same. */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) {
    return a + (b - a) * this.next();
  }
  int(a: number, b: number) {
    return Math.floor(this.range(a, b + 1));
  }
  chance(p: number) {
    return this.next() < p;
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
  weighted<T>(a: readonly T[], w: (t: T) => number): T {
    const total = a.reduce((s, t) => s + w(t), 0);
    let r = this.next() * total;
    for (const t of a) if ((r -= w(t)) <= 0) return t;
    return a[a.length - 1];
  }
  /** roughly normal, mean 0, sd 1 */
  gauss() {
    return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(6.28318 * this.next());
  }
}
