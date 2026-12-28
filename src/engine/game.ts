/**
 * No-Limit Texas Hold'em state machine (pure functions, no React).
 * Player index 0 is always the human; player ids equal their seat index.
 */
import { Card } from './cards';
import { createDeck, Rng, shuffle } from './deck';
import { compareHands, evaluateBest, HandResult } from './evaluator';

export type Street = 'preflop' | 'flop' | 'turn' | 'river';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Phase = 'betting' | 'handOver' | 'gameOver';

export interface Player {
  id: number;
  name: string;
  isHuman: boolean;
  stack: number;
  hole: Card[];
  /** Chips put in on the current street. */
  bet: number;
  /** Chips put in during the whole hand. */
  totalBet: number;
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  /** Eliminated (no chips at the start of a hand). */
  out: boolean;
  lastAction?: string;
}

export type PlayerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  /** Bet or raise so that this player's street bet totals `to`. */
  | { type: 'raise'; to: number };

export interface PotResult {
  amount: number;
  winners: number[];
  /** Hand name when decided at showdown; undefined when everyone else folded. */
  handName?: string;
}

export interface GameConfig {
  opponents: number;
  difficulty: Difficulty;
  startingStack: number;
  bigBlind: number;
  humanName?: string;
}

export interface GameState {
  config: GameConfig;
  players: Player[];
  dealer: number;
  smallBlind: number;
  bigBlind: number;
  deck: Card[];
  board: Card[];
  street: Street;
  /** Seat to act, or -1 when nobody is to act. */
  toAct: number;
  currentBet: number;
  minRaise: number;
  handNumber: number;
  phase: Phase;
  results: PotResult[];
  /** Best hand of each player still in at showdown, by player id. */
  handResults: Record<number, HandResult>;
}

export const BOT_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa'];

function clone(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, hole: [...p.hole] })),
    deck: [...s.deck],
    board: [...s.board],
    results: s.results.map((r) => ({ ...r, winners: [...r.winners] })),
    handResults: { ...s.handResults },
  };
}

export function createGame(config: GameConfig): GameState {
  const n = Math.max(1, Math.min(5, config.opponents)) + 1;
  const players: Player[] = Array.from({ length: n }, (_, i) => ({
    id: i,
    name: i === 0 ? (config.humanName ?? 'Você') : BOT_NAMES[i - 1],
    isHuman: i === 0,
    stack: config.startingStack,
    hole: [],
    bet: 0,
    totalBet: 0,
    folded: false,
    allIn: false,
    acted: false,
    out: false,
  }));
  return {
    config,
    players,
    dealer: -1,
    smallBlind: Math.max(1, Math.floor(config.bigBlind / 2)),
    bigBlind: config.bigBlind,
    deck: [],
    board: [],
    street: 'preflop',
    toAct: -1,
    currentBet: 0,
    minRaise: config.bigBlind,
    handNumber: 0,
    phase: 'handOver',
    results: [],
    handResults: {},
  };
}

const inHand = (p: Player) => !p.out && !p.folded;
const canAct = (p: Player) => inHand(p) && !p.allIn;

export function potSize(s: GameState): number {
  return s.players.reduce((sum, p) => sum + p.totalBet, 0);
}

function nextSeat(s: GameState, from: number, pred: (p: Player) => boolean): number {
  const n = s.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (((from + i) % n) + n) % n;
    if (pred(s.players[idx])) return idx;
  }
  return -1;
}

/** Next seat that still owes an action this street, or -1 when the round is closed. */
function nextToAct(s: GameState, from: number): number {
  const actors = s.players.filter(canAct);
  if (actors.length === 0) return -1;
  // A lone player with chips who already matched the bet has nobody to play against.
  if (actors.length === 1 && actors[0].bet >= s.currentBet && s.players.filter(inHand).length > 1) {
    return -1;
  }
  return nextSeat(s, from, (p) => canAct(p) && (!p.acted || p.bet < s.currentBet));
}

function put(p: Player, amount: number) {
  const a = Math.min(amount, p.stack);
  p.stack -= a;
  p.bet += a;
  p.totalBet += a;
  if (p.stack === 0) p.allIn = true;
}

export function startHand(prev: GameState, rng: Rng = Math.random): GameState {
  const s = clone(prev);
  s.players.forEach((p) => {
    if (p.stack <= 0) p.out = true;
  });
  const active = s.players.filter((p) => !p.out);
  if (s.players[0].out || active.length < 2) {
    s.phase = 'gameOver';
    s.toAct = -1;
    return s;
  }

  s.handNumber += 1;
  s.deck = shuffle(createDeck(), rng);
  s.board = [];
  s.street = 'preflop';
  s.results = [];
  s.handResults = {};
  s.phase = 'betting';
  for (const p of s.players) {
    p.hole = p.out ? [] : [s.deck.pop()!, s.deck.pop()!];
    p.bet = 0;
    p.totalBet = 0;
    p.folded = false;
    p.allIn = false;
    p.acted = false;
    p.lastAction = undefined;
  }

  s.dealer = nextSeat(s, s.dealer, (p) => !p.out);
  const headsUp = active.length === 2;
  const sb = headsUp ? s.dealer : nextSeat(s, s.dealer, (p) => !p.out);
  const bb = nextSeat(s, sb, (p) => !p.out);
  put(s.players[sb], s.smallBlind);
  s.players[sb].lastAction = `SB ${s.players[sb].bet}`;
  put(s.players[bb], s.bigBlind);
  s.players[bb].lastAction = `BB ${s.players[bb].bet}`;
  s.currentBet = s.bigBlind;
  s.minRaise = s.bigBlind;

  s.toAct = nextToAct(s, bb);
  if (s.toAct === -1) return finishRound(s);
  return s;
}

export interface LegalActions {
  toCall: number;
  canCheck: boolean;
  canRaise: boolean;
  /** Smallest legal raise target (street bet total). */
  minTo: number;
  /** All-in target. */
  maxTo: number;
}

export function legalActions(s: GameState, seat = s.toAct): LegalActions {
  const p = s.players[seat];
  const toCall = Math.max(0, Math.min(s.currentBet - p.bet, p.stack));
  const maxTo = p.bet + p.stack;
  return {
    toCall,
    canCheck: s.currentBet - p.bet <= 0,
    canRaise: p.stack > toCall,
    minTo: Math.min(s.currentBet + s.minRaise, maxTo),
    maxTo,
  };
}

export function applyAction(prev: GameState, action: PlayerAction): GameState {
  if (prev.phase !== 'betting' || prev.toAct < 0) return prev;
  const s = clone(prev);
  const p = s.players[s.toAct];
  const owed = s.currentBet - p.bet;

  switch (action.type) {
    case 'fold':
      p.folded = true;
      p.lastAction = 'Fold';
      break;
    case 'check':
      if (owed > 0) return applyAction(prev, { type: 'call' });
      p.lastAction = 'Check';
      break;
    case 'call': {
      if (owed <= 0) return applyAction(prev, { type: 'check' });
      put(p, owed);
      p.lastAction = p.allIn ? 'All-in' : `Call ${p.bet}`;
      break;
    }
    case 'raise': {
      const { minTo, maxTo, canRaise } = legalActions(s);
      if (!canRaise) return applyAction(prev, { type: 'call' });
      const to = Math.min(maxTo, Math.max(minTo, Math.round(action.to)));
      const raiseSize = to - s.currentBet;
      const wasBet = s.currentBet === 0;
      put(p, to - p.bet);
      if (raiseSize >= s.minRaise) {
        s.minRaise = raiseSize;
        // A full raise reopens the action for everyone else.
        s.players.forEach((o) => {
          if (o.id !== p.id) o.acted = false;
        });
      }
      s.currentBet = Math.max(s.currentBet, p.bet);
      p.lastAction = p.allIn ? 'All-in' : `${wasBet ? 'Bet' : 'Raise'} ${p.bet}`;
      break;
    }
  }
  p.acted = true;
  return advance(s);
}

function advance(s: GameState): GameState {
  const remaining = s.players.filter(inHand);
  if (remaining.length === 1) return awardUncontested(s, remaining[0]);
  const next = nextToAct(s, s.toAct);
  if (next !== -1) {
    s.toAct = next;
    return s;
  }
  return finishRound(s);
}

/** Closes the betting round and deals the next street, running the board out if nobody can bet. */
function finishRound(s: GameState): GameState {
  for (;;) {
    for (const p of s.players) {
      p.bet = 0;
      p.acted = false;
    }
    s.currentBet = 0;
    s.minRaise = s.bigBlind;

    if (s.street === 'river') return showdown(s);
    s.deck.pop(); // burn
    if (s.street === 'preflop') {
      s.board.push(s.deck.pop()!, s.deck.pop()!, s.deck.pop()!);
      s.street = 'flop';
    } else {
      s.board.push(s.deck.pop()!);
      s.street = s.street === 'flop' ? 'turn' : 'river';
    }

    const next = nextToAct(s, s.dealer);
    if (next !== -1) {
      s.toAct = next;
      return s;
    }
  }
}

function endHand(s: GameState): GameState {
  s.toAct = -1;
  const botsAlive = s.players.some((p) => !p.isHuman && p.stack > 0);
  s.phase = s.players[0].stack === 0 || !botsAlive ? 'gameOver' : 'handOver';
  return s;
}

function awardUncontested(s: GameState, winner: Player): GameState {
  const amount = potSize(s);
  winner.stack += amount;
  s.results = [{ amount, winners: [winner.id] }];
  return endHand(s);
}

/** Splits the pot into main and side pots by contribution level. */
export function buildPots(players: readonly Player[]): { amount: number; eligible: number[] }[] {
  const levels = [...new Set(players.filter((p) => p.totalBet > 0).map((p) => p.totalBet))].sort(
    (a, b) => a - b,
  );
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const level of levels) {
    const amount = players.reduce(
      (sum, p) => sum + Math.max(0, Math.min(p.totalBet, level) - prev),
      0,
    );
    const eligible = players.filter((p) => inHand(p) && p.totalBet >= level).map((p) => p.id);
    const last = pots[pots.length - 1];
    if (last && (eligible.length === 0 || eligible.join() === last.eligible.join())) {
      last.amount += amount;
    } else {
      pots.push({ amount, eligible });
    }
    prev = level;
  }
  return pots;
}

function showdown(s: GameState): GameState {
  for (const p of s.players.filter(inHand)) {
    s.handResults[p.id] = evaluateBest([...p.hole, ...s.board]);
  }
  // Odd chips go to the first winner left of the dealer.
  const order = (id: number) => (id - s.dealer - 1 + s.players.length) % s.players.length;

  s.results = buildPots(s.players).map(({ amount, eligible }) => {
    let winners: number[] = [];
    for (const id of eligible) {
      if (winners.length === 0) {
        winners = [id];
        continue;
      }
      const c = compareHands(s.handResults[id], s.handResults[winners[0]]);
      if (c > 0) winners = [id];
      else if (c === 0) winners.push(id);
    }
    winners.sort((a, b) => order(a) - order(b));
    const share = Math.floor(amount / winners.length);
    winners.forEach((id, i) => {
      s.players[id].stack += share + (i === 0 ? amount - share * winners.length : 0);
    });
    return { amount, winners, handName: s.handResults[winners[0]]?.name };
  });
  return endHand(s);
}
