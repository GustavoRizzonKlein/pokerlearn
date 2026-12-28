/// <reference types="jest" />
import {
  Card, HandCategory, cardLabel, compareHands, createDeck, deal, evaluateBest, evaluateFive,
  findWinners, parseCard, seededRng, shuffle,
} from '..';

const h = (s: string) => s.split(' ') as Card[];
const cat = (s: string) => evaluateFive(h(s)).category;

describe('cards', () => {
  it('parses and labels cards', () => {
    expect(parseCard('Ah')).toEqual({ rank: 'A', suit: 'h' });
    expect(cardLabel('Td')).toBe('10♦');
    expect(() => parseCard('1x')).toThrow();
  });
});

describe('deck', () => {
  it('has 52 unique cards', () => {
    expect(new Set(createDeck()).size).toBe(52);
  });
  it('shuffles deterministically with a seed', () => {
    expect(shuffle(createDeck(), seededRng(42))).toEqual(shuffle(createDeck(), seededRng(42)));
  });
  it('deals without excluded cards', () => {
    const cards = deal(50, ['Ah', 'Ks']);
    expect(cards).not.toContain('Ah');
    expect(cards).not.toContain('Ks');
  });
});

describe('evaluateFive categories', () => {
  it.each([
    ['Ah Kh Qh Jh Th', HandCategory.RoyalFlush],
    ['9s 8s 7s 6s 5s', HandCategory.StraightFlush],
    ['5d 4d 3d 2d Ad', HandCategory.StraightFlush],
    ['7c 7d 7h 7s 2c', HandCategory.FourOfAKind],
    ['8c 8d 8h Kc Kd', HandCategory.FullHouse],
    ['Ac 9c 7c 4c 2c', HandCategory.Flush],
    ['Ac 2d 3h 4s 5c', HandCategory.Straight],
    ['Tc Jd Qh Ks Ac', HandCategory.Straight],
    ['Qc Qd Qh 4s 2c', HandCategory.ThreeOfAKind],
    ['Jc Jd 4h 4s 9c', HandCategory.TwoPair],
    ['Tc Td 8h 4s 2c', HandCategory.OnePair],
    ['Ac Jd 8h 4s 2c', HandCategory.HighCard],
    ['Qc Kd Ah 2s 3c', HandCategory.HighCard], // no wrap-around straight
  ])('%s', (hand, expected) => {
    expect(cat(hand)).toBe(expected);
  });
});

describe('compareHands', () => {
  const cmp = (a: string, b: string) => Math.sign(compareHands(evaluateFive(h(a)), evaluateFive(h(b))));
  it('higher category wins', () => expect(cmp('2c 3c 4c 5c 7c', 'Ac Ad Ah Ks Kd')).toBe(-1));
  it('wheel is the lowest straight', () => expect(cmp('Ac 2d 3h 4s 5c', '2c 3d 4h 5s 6c')).toBe(-1));
  it('kicker breaks pair tie', () => expect(cmp('Ac Ad Kh 4s 2c', 'Ah As Qh 4d 2d')).toBe(1));
  it('two pair compares second pair', () => expect(cmp('Kc Kd 9h 9s 2c', 'Kh Ks 8h 8s Ac')).toBe(1));
  it('full house compares trips first', () => expect(cmp('3c 3d 3h 2s 2c', '2h 2d 2s As Ac')).toBe(1));
  it('identical ranks tie', () => expect(cmp('Ac Kd Qh Js 9c', 'Ad Kh Qs Jc 9d')).toBe(0));
});

describe('evaluateBest / findWinners', () => {
  it('finds the best 5 of 7', () => {
    const r = evaluateBest(h('7h 3d Ah Kd 7c 7s 2h'));
    expect(r.category).toBe(HandCategory.ThreeOfAKind);
    expect(r.name).toBe('Trinca');
  });
  it('finds a flush hidden among 7 cards', () => {
    expect(evaluateBest(h('2h 9h Ah Kd 7h 7s 4h')).category).toBe(HandCategory.Flush);
  });
  it('picks the winner (trips beat two pair)', () => {
    expect(findWinners([h('As Qc'), h('7h 3d')], h('Ah Kd 7c 7s 2h'))).toEqual([1]);
  });
  it('detects a split pot when the board plays', () => {
    expect(findWinners([h('2c 3d'), h('2d 3c')], h('Ah Kh Qh Jh Th'))).toEqual([0, 1]);
  });
  it('rejects duplicated cards', () => {
    expect(() => evaluateBest(h('Ah Ah Kd 7c 7s'))).toThrow();
  });
});

