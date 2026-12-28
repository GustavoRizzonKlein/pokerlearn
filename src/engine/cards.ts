/** Card notation: rank + suit, e.g. "Ah" (Ace of hearts), "Td" (Ten of diamonds). */

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;
export const SUITS = ['c', 'd', 'h', 's'] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];
export type Card = `${Rank}${Suit}`;

export const SUIT_SYMBOL: Record<Suit, string> = { c: '♣', d: '♦', h: '♥', s: '♠' };
export const SUIT_NAME_PT: Record<Suit, string> = { c: 'paus', d: 'ouros', h: 'copas', s: 'espadas' };
export const RANK_NAME_PT: Record<Rank, string> = {
  '2': 'Dois', '3': 'Três', '4': 'Quatro', '5': 'Cinco', '6': 'Seis', '7': 'Sete', '8': 'Oito',
  '9': 'Nove', T: 'Dez', J: 'Valete', Q: 'Dama', K: 'Rei', A: 'Ás',
};

/** Numeric value 2..14 (Ace high). */
export function rankValue(rank: Rank): number {
  return RANKS.indexOf(rank) + 2;
}

export function parseCard(card: string): { rank: Rank; suit: Suit } {
  const rank = card[0] as Rank;
  const suit = card[1] as Suit;
  if (card.length !== 2 || !RANKS.includes(rank) || !SUITS.includes(suit)) {
    throw new Error(`Carta inválida: "${card}"`);
  }
  return { rank, suit };
}

export function isCard(value: string): value is Card {
  try {
    parseCard(value);
    return true;
  } catch {
    return false;
  }
}

/** Display label, e.g. "A♥". */
export function cardLabel(card: Card): string {
  const { rank, suit } = parseCard(card);
  return `${rank === 'T' ? '10' : rank}${SUIT_SYMBOL[suit]}`;
}
