import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  applyAction, CoachAdvice, CoachFeedback, createGame, decideBot, GameConfig, getAdvice,
  judgeAction, PlayerAction, startHand,
} from '@/engine';

const BOT_DELAY_MS = 750;
export const HUMAN = 0;

export function usePokerGame(config: GameConfig, coachEnabled: boolean) {
  const [state, setState] = useState(() => startHand(createGame(config)));
  const [feedback, setFeedback] = useState<CoachFeedback | null>(null);

  const isHumanTurn = state.phase === 'betting' && state.toAct === HUMAN;

  const advice: CoachAdvice | null = useMemo(
    () => (isHumanTurn && coachEnabled ? getAdvice(state, HUMAN) : null),
    [state, isHumanTurn, coachEnabled],
  );

  // Bots act on their own after a short pause so the player can follow the action.
  useEffect(() => {
    if (state.phase !== 'betting' || state.toAct === HUMAN || state.toAct < 0) return;
    const timer = setTimeout(() => {
      setState((s) => (s.toAct === state.toAct ? applyAction(s, decideBot(s, s.toAct)) : s));
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const act = useCallback(
    (action: PlayerAction) => {
      if (!isHumanTurn) return;
      setFeedback(advice ? judgeAction(advice, action) : null);
      setState((s) => applyAction(s, action));
    },
    [isHumanTurn, advice],
  );

  const nextHand = useCallback(() => {
    setFeedback(null);
    setState((s) => startHand(s));
  }, []);

  const restart = useCallback(() => {
    setFeedback(null);
    setState(startHand(createGame(config)));
  }, [config]);

  return { state, isHumanTurn, advice, feedback, dismissFeedback: () => setFeedback(null), act, nextHand, restart };
}
