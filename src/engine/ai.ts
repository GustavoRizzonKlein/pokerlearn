import { Card } from './cards';
import { createDeck, Rng } from './deck';
import { cardToInt, scoreHand } from './fast-eval';
import { Difficulty, GameState, legalActions, PlayerAction, potSize } from './game';

/**
 * Monte Carlo estimate of the chance to win (ties count fractionally)
 * against `opponents` random hands.
 */
export function estimateEquity(
  hole: readonly Card[],
  board: readonly Card[],
  opponents: number,
  iterations: number,
  rng: Rng = Math.random,
): number {
  if (opponents <= 0) return 1;
  const known = new Set<Card>([...hole, ...board]);
  const deck = createDeck().filter((c) => !known.has(c)).map(cardToInt);
  const myHole = hole.map(cardToInt);
  const knownBoard = board.map(cardToInt);
  const missing = 5 - board.length;
  const need = opponents * 2 + missing;
  const fullBoard = new Array<number>(5);
  const mineCards = new Array<number>(7);
  const theirCards = new Array<number>(7);
  let score = 0;

  for (let i = 0; i < iterations; i++) {
    // Partial Fisher–Yates: only the first `need` cards get shuffled.
    for (let j = 0; j < need; j++) {
      const k = j + Math.floor(rng() * (deck.length - j));
      const t = deck[j];
      deck[j] = deck[k];
      deck[k] = t;
    }
    for (let b = 0; b < 5; b++) fullBoard[b] = b < knownBoard.length ? knownBoard[b] : deck[b - knownBoard.length];
    for (let b = 0; b < 5; b++) mineCards[b] = theirCards[b] = fullBoard[b];
    mineCards[5] = myHole[0];
    mineCards[6] = myHole[1];
    const mine = scoreHand(mineCards);

    let lost = false;
    let ties = 0;
    for (let o = 0; o < opponents; o++) {
      theirCards[5] = deck[missing + o * 2];
      theirCards[6] = deck[missing + o * 2 + 1];
      const theirs = scoreHand(theirCards);
      if (theirs > mine) {
        lost = true;
        break;
      }
      if (theirs === mine) ties++;
    }
    if (!lost) score += 1 / (ties + 1);
  }
  return score / iterations;
}

export interface Situation {
  equity: number;
  /** Equity relative to a fair share: 1 = average hand for this many opponents. */
  relative: number;
  toCall: number;
  pot: number;
  /** Fraction of the final pot you must put in: the minimum equity a call needs. */
  potOdds: number;
  opponents: number;
}

export function readSituation(s: GameState, seat: number, iterations: number, rng: Rng): Situation {
  const p = s.players[seat];
  const opponents = s.players.filter((o) => o.id !== seat && !o.out && !o.folded).length;
  const equity = estimateEquity(p.hole, s.board, opponents, iterations, rng);
  const { toCall } = legalActions(s, seat);
  const pot = potSize(s);
  return {
    equity,
    relative: equity * (opponents + 1),
    toCall,
    pot,
    potOdds: toCall > 0 ? toCall / (pot + toCall) : 0,
    opponents,
  };
}

/** Raise target sized as a fraction of the pot, rounded to the small blind. */
export function sizedRaise(s: GameState, seat: number, potFraction: number): number {
  const { toCall, minTo, maxTo } = legalActions(s, seat);
  const p = s.players[seat];
  const raiseBy = Math.round(((potSize(s) + toCall) * potFraction) / s.smallBlind) * s.smallBlind;
  return Math.min(maxTo, Math.max(minTo, p.bet + toCall + raiseBy));
}

const ITERATIONS: Record<Difficulty, number> = { easy: 80, medium: 180, hard: 320 };

export function decideBot(s: GameState, seat: number, rng: Rng = Math.random): PlayerAction {
  const difficulty = s.config.difficulty;
  const sit = readSituation(s, seat, ITERATIONS[difficulty], rng);
  const la = legalActions(s, seat);
  const r = rng();
  const check: PlayerAction = la.canCheck ? { type: 'check' } : { type: 'fold' };
  const raise = (fraction: number): PlayerAction =>
    la.canRaise ? { type: 'raise', to: sizedRaise(s, seat, fraction) } : { type: 'call' };

  if (difficulty === 'easy') {
    // Loose and passive: calls too much, rarely raises, misjudges hands.
    const eq = sit.equity + (rng() - 0.5) * 0.3;
    if (eq * (sit.opponents + 1) > 1.7 && r < 0.35) return raise(0.5);
    if (la.canCheck) return { type: 'check' };
    if (eq > sit.potOdds * 0.7 || r < 0.3) return { type: 'call' };
    return { type: 'fold' };
  }

  if (difficulty === 'medium') {
    // Follows pot odds, raises good hands, bluffs a little.
    if (sit.relative > 1.6) return raise(0.6 + rng() * 0.3);
    if (la.canCheck) return r < 0.07 && s.street !== 'preflop' ? raise(0.5) : { type: 'check' };
    if (sit.equity >= sit.potOdds + 0.04) return { type: 'call' };
    return check;
  }

  // Hard: pot odds, bet sizing, slow-plays, position-aware bluffs and short-stack shoves.
  const p = s.players[seat];
  const stackInBB = p.stack / s.bigBlind;
  if (s.street === 'preflop' && stackInBB < 12 && sit.relative > 1.45) {
    return { type: 'raise', to: la.maxTo };
  }
  if (sit.relative > 1.9) {
    if (la.canCheck && r < 0.15 && s.street !== 'river') return { type: 'check' }; // trap
    return raise(0.7 + rng() * 0.4);
  }
  if (sit.relative > 1.4) return raise(0.5 + rng() * 0.2);
  if (la.canCheck) {
    const isLastToAct = s.players
      .slice(seat + 1)
      .every((o) => o.out || o.folded || o.allIn);
    if (s.street !== 'preflop' && sit.opponents <= 2 && r < (isLastToAct ? 0.22 : 0.1)) {
      return raise(0.55); // bluff
    }
    return { type: 'check' };
  }
  if (sit.equity >= sit.potOdds) return { type: 'call' };
  return { type: 'fold' };
}
