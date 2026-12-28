import { Card, parseCard, Rank, RANK_NAME_PT, rankValue } from './cards';
import { Rng } from './deck';
import { evaluateBest } from './evaluator';
import { GameState, PlayerAction, Street } from './game';
import { readSituation, sizedRaise } from './ai';

export type Move = 'fold' | 'check' | 'call' | 'raise';

export interface CoachAdvice {
  /** Short label for the current hand, e.g. "Par de Ases · premium" or "Dois Pares". */
  handLabel: string;
  equity: number;
  potOdds: number;
  toCall: number;
  recommendation: Move;
  raiseTo?: number;
  reason: string;
  /** Concept of the current street, for beginners. */
  streetTip: string;
}

export interface CoachFeedback {
  verdict: 'good' | 'ok' | 'bad';
  title: string;
  message: string;
}

const PAIR_NAME: Record<Rank, string> = {
  A: 'Ases', K: 'Reis', Q: 'Damas', J: 'Valetes', T: '10', '9': '9', '8': '8',
  '7': '7', '6': '6', '5': '5', '4': '4', '3': '3', '2': '2',
};

const STREET_TIP: Record<Street, string> = {
  preflop: 'Pré-flop: só você vê suas 2 cartas. Mãos fortes e posição tardia (agir por último) valem mais.',
  flop: 'Flop: 3 cartas comunitárias. Veja se você formou par ou mais, ou se tem um projeto de sequência ou flush.',
  turn: 'Turn: a 4ª carta. As apostas costumam ficar maiores, então proteja suas fichas com mãos fracas.',
  river: 'River: a última carta. Não há mais cartas por vir: sua mão é o que você tem agora.',
};

export function describeStartingHand(hole: readonly Card[]): string {
  const [a, b] = hole.map(parseCard).sort((x, y) => rankValue(y.rank) - rankValue(x.rank));
  const hi = rankValue(a.rank);
  const lo = rankValue(b.rank);
  const suited = a.suit === b.suit;
  const gap = hi - lo;

  let name: string;
  let tier: string;
  if (hi === lo) {
    name = `Par de ${PAIR_NAME[a.rank]}`;
    tier = hi >= 11 ? 'premium' : hi >= 8 ? 'forte' : 'jogável';
  } else {
    name = `${RANK_NAME_PT[a.rank]} e ${RANK_NAME_PT[b.rank]}${suited ? ' do mesmo naipe' : ''}`;
    if (hi === 14 && lo >= 12) tier = hi === 14 && lo === 13 ? 'premium' : 'forte';
    else if (lo >= 10 || (hi === 14 && suited)) tier = 'forte';
    else if (suited && gap <= 2 && lo >= 5) tier = 'jogável';
    else if (gap === 1 && lo >= 8) tier = 'jogável';
    else tier = 'fraca';
  }
  return `${name} · ${tier}`;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function getAdvice(s: GameState, seat: number, rng: Rng = Math.random): CoachAdvice {
  const p = s.players[seat];
  const sit = readSituation(s, seat, 400, rng);
  const handLabel =
    s.board.length === 0 ? describeStartingHand(p.hole) : evaluateBest([...p.hole, ...s.board]).name;
  const fair = 1 / (sit.opponents + 1);
  const base = { handLabel, equity: sit.equity, potOdds: sit.potOdds, toCall: sit.toCall, streetTip: STREET_TIP[s.street] };
  const vs = sit.opponents === 1 ? '1 adversário' : `${sit.opponents} adversários`;
  const canRaise = p.stack > sit.toCall;

  if (sit.relative > 1.5 && canRaise) {
    return {
      ...base,
      recommendation: 'raise',
      raiseTo: sizedRaise(s, seat, 0.6),
      reason: `Sua chance de vencer é ~${pct(sit.equity)} contra ${vs}, bem acima da média (${pct(fair)}). Aumente para ganhar mais fichas com uma mão forte.`,
    };
  }
  if (sit.toCall === 0) {
    return {
      ...base,
      recommendation: 'check',
      reason: `Ninguém apostou. Com ~${pct(sit.equity)} de chance (a média é ${pct(fair)}), passar a vez e ver a próxima carta de graça é uma boa.`,
    };
  }
  if (sit.equity >= sit.potOdds) {
    return {
      ...base,
      recommendation: 'call',
      reason: `Pagar ${sit.toCall} num pote de ${sit.pot + sit.toCall} exige vencer ${pct(sit.potOdds)} das vezes. Sua chance é ~${pct(sit.equity)}, então pagar compensa.`,
    };
  }
  return {
    ...base,
    recommendation: 'fold',
    reason: `Pagar ${sit.toCall} exige vencer ${pct(sit.potOdds)} das vezes, mas sua chance é só ~${pct(sit.equity)}. Desistir agora economiza fichas.`,
  };
}

const MOVE_PT: Record<Move, string> = { fold: 'desistir', check: 'passar', call: 'pagar', raise: 'aumentar' };

export function judgeAction(advice: CoachAdvice, action: PlayerAction): CoachFeedback {
  const move: Move = action.type;
  const rec = advice.recommendation;
  if (move === rec || (rec === 'check' && move === 'call' && advice.toCall === 0)) {
    return { verdict: 'good', title: 'Boa jogada!', message: `Era isso: ${advice.reason}` };
  }
  if (move === 'fold' && advice.toCall === 0) {
    return {
      verdict: 'bad',
      title: 'Não precisava desistir',
      message: 'Ninguém tinha apostado: você podia passar a vez de graça e continuar na mão.',
    };
  }
  if (move === 'fold' && (rec === 'raise' || rec === 'call')) {
    return {
      verdict: 'bad',
      title: 'Desistiu de uma boa mão',
      message: `O melhor era ${MOVE_PT[rec]}. ${advice.reason}`,
    };
  }
  if ((move === 'call' || move === 'raise') && rec === 'fold') {
    const close = advice.potOdds - advice.equity < 0.08;
    return {
      verdict: close ? 'ok' : 'bad',
      title: close ? 'Jogada arriscada' : 'Pagou caro demais',
      message: advice.reason,
    };
  }
  if (move === 'raise' && rec !== 'raise') {
    return {
      verdict: 'ok',
      title: 'Agressivo',
      message: `Aumentar aqui funciona às vezes como blefe, mas o mais seguro era ${MOVE_PT[rec]}. ${advice.reason}`,
    };
  }
  return {
    verdict: 'ok',
    title: 'Jogada aceitável',
    message: `Daria para ${MOVE_PT[rec]}. ${advice.reason}`,
  };
}
