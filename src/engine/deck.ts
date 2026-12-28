import { Card, RANKS, SUITS } from './cards';

export type Rng = () => number;

export function createDeck(): Card[] {
  return SUITS.flatMap((s) => RANKS.map((r) => `${r}${s}` as Card));
}

/** Fisher–Yates shuffle; returns a new array. Pass a seeded rng for reproducible exercises. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic PRNG (mulberry32). */
export function seededRng(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deals `count` cards off a shuffled deck, excluding any already in play. */
export function deal(count: number, exclude: readonly Card[] = [], rng: Rng = Math.random): Card[] {
  const available = createDeck().filter((c) => !exclude.includes(c));
  if (count > available.length) throw new Error('Cartas insuficientes no baralho');
  return shuffle(available, rng).slice(0, count);
}
