/// <reference types="jest" />
import {
  applyAction, buildPots, cardToInt, compareHands, deal, evaluateBest, scoreHand, createGame, decideBot, describeStartingHand, Difficulty, estimateEquity,
  GameState, getAdvice, judgeAction, legalActions, Player, seededRng, startHand,
} from '..';

const cfg = (opponents = 2, difficulty: Difficulty = 'medium') => ({
  opponents, difficulty, startingStack: 1000, bigBlind: 10,
});
const chips = (s: GameState) => s.players.reduce((t, p) => t + p.stack + (s.phase === 'betting' ? p.totalBet : 0), 0);

describe('startHand', () => {
  it('posts blinds and deals two cards each', () => {
    const s = startHand(createGame(cfg(2)), seededRng(1));
    expect(s.dealer).toBe(0);
    expect(s.players[1].bet).toBe(5);
    expect(s.players[2].bet).toBe(10);
    expect(s.toAct).toBe(0); // UTG is the dealer with 3 players
    s.players.forEach((p) => expect(p.hole).toHaveLength(2));
  });

  it('heads-up: dealer posts the small blind and acts first preflop', () => {
    const s = startHand(createGame(cfg(1)), seededRng(1));
    expect(s.players[s.dealer].bet).toBe(5);
    expect(s.toAct).toBe(s.dealer);
  });
});

describe('betting', () => {
  it('everyone folding to the big blind awards the pot', () => {
    let s = startHand(createGame(cfg(2)), seededRng(2));
    s = applyAction(s, { type: 'fold' });
    s = applyAction(s, { type: 'fold' });
    expect(s.phase).toBe('handOver');
    expect(s.results[0]).toEqual({ amount: 15, winners: [2] });
    expect(s.players[2].stack).toBe(1005);
  });

  it('calls close the round and deal the flop', () => {
    let s = startHand(createGame(cfg(2)), seededRng(3));
    s = applyAction(s, { type: 'call' });
    s = applyAction(s, { type: 'call' });
    s = applyAction(s, { type: 'check' });
    expect(s.street).toBe('flop');
    expect(s.board).toHaveLength(3);
    expect(s.toAct).toBe(1); // first after the dealer
  });

  it('enforces the minimum raise and reopens action', () => {
    let s = startHand(createGame(cfg(2)), seededRng(4));
    expect(legalActions(s).minTo).toBe(20);
    s = applyAction(s, { type: 'raise', to: 12 }); // too small: bumped to 20
    expect(s.currentBet).toBe(20);
    s = applyAction(s, { type: 'raise', to: 60 });
    expect(s.minRaise).toBe(40);
    expect(s.toAct).toBe(2);
  });

  it('all-in runs the board out to showdown', () => {
    let s = startHand(createGame(cfg(1)), seededRng(5));
    s = applyAction(s, { type: 'raise', to: 1000 });
    s = applyAction(s, { type: 'call' });
    expect(s.board).toHaveLength(5);
    expect(s.phase === 'handOver' || s.phase === 'gameOver').toBe(true);
    expect(s.players[0].stack + s.players[1].stack).toBe(2000);
  });
});

describe('side pots', () => {
  const p = (id: number, totalBet: number, folded = false): Player => ({
    id, name: '', isHuman: id === 0, stack: 0, hole: [], bet: 0, totalBet,
    folded, allIn: false, acted: true, out: false,
  });
  it('splits by contribution levels', () => {
    expect(buildPots([p(0, 50), p(1, 200), p(2, 200)])).toEqual([
      { amount: 150, eligible: [0, 1, 2] },
      { amount: 300, eligible: [1, 2] },
    ]);
  });
  it('folded chips stay in the pot but the folder is not eligible', () => {
    expect(buildPots([p(0, 100, true), p(1, 100), p(2, 100)])).toEqual([
      { amount: 300, eligible: [1, 2] },
    ]);
  });
});

describe('full games between bots', () => {
  it.each<Difficulty>(['easy', 'medium', 'hard'])('%s: conserves chips and always progresses', (difficulty) => {
    const rng = seededRng(99);
    let s = createGame({ ...cfg(5, difficulty), startingStack: 300 });
    const total = 300 * 6;
    for (let hand = 0; hand < 40 && s.phase !== 'gameOver'; hand++) {
      s = startHand(s, rng);
      let guard = 0;
      while (s.phase === 'betting') {
        s = applyAction(s, decideBot(s, s.toAct, rng));
        if (++guard > 200) throw new Error('hand did not finish');
      }
      expect(chips(s)).toBe(total);
      s.players.forEach((pl) => expect(pl.stack).toBeGreaterThanOrEqual(0));
    }
  });
});

describe('equity and coach', () => {
  it('pocket aces are a big favourite heads-up', () => {
    expect(estimateEquity(['Ah', 'As'], [], 1, 600, seededRng(1))).toBeGreaterThan(0.75);
  });
  it('describes starting hands', () => {
    expect(describeStartingHand(['As', 'Ah'])).toBe('Par de Ases · premium');
    expect(describeStartingHand(['7d', '2c'])).toBe('Sete e Dois · fraca');
  });
  it('recommends raising aces and flags folding them', () => {
    let s = startHand(createGame(cfg(1)), seededRng(7));
    s.players[0].hole = ['Ah', 'As'];
    s = { ...s, toAct: 0 };
    const advice = getAdvice(s, 0, seededRng(1));
    expect(advice.recommendation).toBe('raise');
    expect(judgeAction(advice, { type: 'fold' }).verdict).toBe('bad');
    expect(judgeAction(advice, { type: 'raise', to: 40 }).verdict).toBe('good');
  });
});

describe('fast evaluator', () => {
  it('ranks 7-card hands exactly like evaluateBest', () => {
    const rng = seededRng(123);
    for (let i = 0; i < 3000; i++) {
      const a = deal(9, [], rng);
      const board = a.slice(0, 5);
      const h1 = [...a.slice(5, 7), ...board];
      const h2 = [...a.slice(7, 9), ...board];
      const slow = Math.sign(compareHands(evaluateBest(h1), evaluateBest(h2)));
      const fast = Math.sign(scoreHand(h1.map(cardToInt)) - scoreHand(h2.map(cardToInt)));
      expect(fast).toBe(slow);
    }
  });
});
