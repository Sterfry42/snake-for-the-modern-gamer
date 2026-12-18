/** Player-scoped least-recently-seen rotation. Randomness only breaks ties among unseen content. */
export class DatingVariety {
  private readonly lastSeen = new Map<string, Map<string, number>>();
  private clock = 0;

  constructor(private readonly rng: () => number) {}

  pick<T>(player: string, category: string, candidates: readonly T[], id: (value: T) => string): T {
    if (!candidates.length) throw new Error('A dating content pool cannot be empty');
    const scope = JSON.stringify([player, category]);
    let seen = this.lastSeen.get(scope);
    if (!seen) {
      seen = new Map();
      this.lastSeen.set(scope, seen);
    }
    const oldest = Math.min(...candidates.map((candidate) => seen.get(id(candidate)) ?? 0));
    const pool = candidates.filter((candidate) => (seen.get(id(candidate)) ?? 0) === oldest);
    const chosen = pool[Math.floor(this.rng() * pool.length)] ?? pool[0]!;
    seen.set(id(chosen), ++this.clock);
    return chosen;
  }
}
