/**
 * Fast hand scoring for simulations: cards as ints ((rank << 2) | suit, rank 2..14)
 * and one comparable number per hand. Higher score = better hand.
 * Use `evaluateBest` when you need the hand name or the 5 cards that make it.
 */
import { Card, parseCard, rankValue, SUITS } from './cards';

export function cardToInt(card: Card): number {
  const { rank, suit } = parseCard(card);
  return (rankValue(rank) << 2) | SUITS.indexOf(suit);
}

const BASE = 16;
function encode(category: number, ranks: number[]): number {
  let v = category;
  for (let i = 0; i < 5; i++) v = v * BASE + (ranks[i] ?? 0);
  return v;
}

function straightHigh(mask: number): number {
  if (mask & (1 << 14)) mask |= 1 << 1; // ace plays low
  for (let hi = 14; hi >= 5; hi--) {
    if (((mask >> (hi - 4)) & 0x1f) === 0x1f) return hi;
  }
  return 0;
}

function topRanks(mask: number, n: number, exclude: number[] = []): number[] {
  const out: number[] = [];
  for (let r = 14; r >= 2 && out.length < n; r--) {
    if (mask & (1 << r) && !exclude.includes(r)) out.push(r);
  }
  return out;
}

/** Score of the best 5-card hand within 5–7 cards. */
export function scoreHand(cards: readonly number[]): number {
  const counts = new Array<number>(15).fill(0);
  const suitMask = [0, 0, 0, 0];
  const suitCount = [0, 0, 0, 0];
  let mask = 0;
  for (const c of cards) {
    const r = c >> 2;
    const s = c & 3;
    counts[r]++;
    suitMask[s] |= 1 << r;
    suitCount[s]++;
    mask |= 1 << r;
  }

  let flush = -1;
  for (let s = 0; s < 4; s++) {
    if (suitCount[s] >= 5) {
      const sf = straightHigh(suitMask[s]);
      if (sf) return encode(8, [sf]);
      flush = encode(5, topRanks(suitMask[s], 5));
    }
  }

  let quad = 0;
  const trips: number[] = [];
  const pairs: number[] = [];
  for (let r = 14; r >= 2; r--) {
    if (counts[r] === 4) quad = r;
    else if (counts[r] === 3) trips.push(r);
    else if (counts[r] === 2) pairs.push(r);
  }

  if (quad) return encode(7, [quad, ...topRanks(mask, 1, [quad])]);
  if (trips.length && (trips.length > 1 || pairs.length)) {
    return encode(6, [trips[0], Math.max(trips[1] ?? 0, pairs[0] ?? 0)]);
  }
  if (flush >= 0) return flush;
  const st = straightHigh(mask);
  if (st) return encode(4, [st]);
  if (trips.length) return encode(3, [trips[0], ...topRanks(mask, 2, [trips[0]])]);
  if (pairs.length >= 2) {
    return encode(2, [pairs[0], pairs[1], ...topRanks(mask, 1, [pairs[0], pairs[1]])]);
  }
  if (pairs.length === 1) return encode(1, [pairs[0], ...topRanks(mask, 3, [pairs[0]])]);
  return encode(0, topRanks(mask, 5));
}
