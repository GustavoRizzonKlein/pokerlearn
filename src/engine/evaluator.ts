import { Card, parseCard, rankValue } from './cards';

export enum HandCategory {
  HighCard = 0,
  OnePair,
  TwoPair,
  ThreeOfAKind,
  Straight,
  Flush,
  FullHouse,
  FourOfAKind,
  StraightFlush,
  RoyalFlush,
}

export const CATEGORY_NAME_PT: Record<HandCategory, string> = {
  [HandCategory.HighCard]: 'Carta Alta',
  [HandCategory.OnePair]: 'Um Par',
  [HandCategory.TwoPair]: 'Dois Pares',
  [HandCategory.ThreeOfAKind]: 'Trinca',
  [HandCategory.Straight]: 'Sequência',
  [HandCategory.Flush]: 'Flush',
  [HandCategory.FullHouse]: 'Full House',
  [HandCategory.FourOfAKind]: 'Quadra',
  [HandCategory.StraightFlush]: 'Straight Flush',
  [HandCategory.RoyalFlush]: 'Royal Flush',
};

export interface HandResult {
  category: HandCategory;
  name: string;
  /** Tiebreak values, most significant first (category is compared before these). */
  kickers: number[];
  /** The 5 cards that make the hand. */
  cards: Card[];
}

/** Evaluates exactly 5 cards. */
export function evaluateFive(cards: readonly Card[]): HandResult {
  if (cards.length !== 5) throw new Error('evaluateFive precisa de 5 cartas');
  if (new Set(cards).size !== 5) throw new Error('Cartas repetidas');

  const parsed = cards.map(parseCard);
  const values = parsed.map((c) => rankValue(c.rank)).sort((a, b) => b - a);
  const isFlush = parsed.every((c) => c.suit === parsed[0].suit);

  const unique = [...new Set(values)];
  let straightHigh = 0;
  if (unique.length === 5) {
    if (unique[0] - unique[4] === 4) straightHigh = unique[0];
    else if (unique.join() === '14,5,4,3,2') straightHigh = 5; // wheel A-2-3-4-5
  }

  // Group by count desc, then value desc: e.g. full house 8-8-8-K-K -> [[8,3],[13,2]]
  const counts = new Map<number, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const byGroup = groups.map(([v]) => v);
  const shape = groups.map(([, n]) => n).join('');

  let category: HandCategory;
  let kickers: number[];

  if (straightHigh && isFlush) {
    category = straightHigh === 14 ? HandCategory.RoyalFlush : HandCategory.StraightFlush;
    kickers = [straightHigh];
  } else if (shape === '41') {
    category = HandCategory.FourOfAKind;
    kickers = byGroup;
  } else if (shape === '32') {
    category = HandCategory.FullHouse;
    kickers = byGroup;
  } else if (isFlush) {
    category = HandCategory.Flush;
    kickers = values;
  } else if (straightHigh) {
    category = HandCategory.Straight;
    kickers = [straightHigh];
  } else if (shape === '311') {
    category = HandCategory.ThreeOfAKind;
    kickers = byGroup;
  } else if (shape === '221') {
    category = HandCategory.TwoPair;
    kickers = byGroup;
  } else if (shape === '2111') {
    category = HandCategory.OnePair;
    kickers = byGroup;
  } else {
    category = HandCategory.HighCard;
    kickers = values;
  }

  return { category, name: CATEGORY_NAME_PT[category], kickers, cards: [...cards] };
}

/** Positive if a beats b, negative if b beats a, 0 for a tie. */
export function compareHands(a: HandResult, b: HandResult): number {
  if (a.category !== b.category) return a.category - b.category;
  for (let i = 0; i < Math.max(a.kickers.length, b.kickers.length); i++) {
    const d = (a.kickers[i] ?? 0) - (b.kickers[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

function* combinations<T>(items: readonly T[], k: number, start = 0, acc: T[] = []): Generator<T[]> {
  if (acc.length === k) {
    yield [...acc];
    return;
  }
  for (let i = start; i <= items.length - (k - acc.length); i++) {
    acc.push(items[i]);
    yield* combinations(items, k, i + 1, acc);
    acc.pop();
  }
}

/** Best 5-card hand out of 5–7 cards (e.g. 2 hole cards + board). */
export function evaluateBest(cards: readonly Card[]): HandResult {
  if (cards.length < 5 || cards.length > 7) throw new Error('Informe de 5 a 7 cartas');
  if (new Set(cards).size !== cards.length) throw new Error('Cartas repetidas');
  let best: HandResult | null = null;
  for (const combo of combinations(cards, 5)) {
    const r = evaluateFive(combo);
    if (!best || compareHands(r, best) > 0) best = r;
  }
  return best!;
}

/** Indices of the winning hands (more than one on a split pot). */
export function findWinners(holeCards: readonly (readonly Card[])[], board: readonly Card[]): number[] {
  const results = holeCards.map((h) => evaluateBest([...h, ...board]));
  let winners = [0];
  for (let i = 1; i < results.length; i++) {
    const c = compareHands(results[i], results[winners[0]]);
    if (c > 0) winners = [i];
    else if (c === 0) winners.push(i);
  }
  return winners;
}
