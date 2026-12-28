import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlayingCard } from '@/components/cards/playing-card';
import { ActionBar } from '@/components/poker/action-bar';
import { CoachPanel, FeedbackToast } from '@/components/poker/coach-panel';
import { HandRankingsModal } from '@/components/poker/hand-rankings';
import { Seat } from '@/components/poker/seat';
import { C, MAX_WIDTH, R } from '@/constants/poker-theme';
import {
  Card, describeStartingHand, Difficulty, evaluateBest, GameConfig, GameState, legalActions, potSize, Street,
} from '@/engine';
import { HUMAN, usePokerGame } from '@/hooks/use-poker-game';

const BIG_BLIND = 10;
const STREET_PT: Record<Street, string> = { preflop: 'Pré-flop', flop: 'Flop', turn: 'Turn', river: 'River' };
const DIFF_PT: Record<Difficulty, string> = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' };

export default function TableScreen() {
  const params = useLocalSearchParams<{ opponents?: string; difficulty?: Difficulty; stackBB?: string; coach?: string }>();
  const config: GameConfig = useMemo(
    () => ({
      opponents: Number(params.opponents ?? 3),
      difficulty: params.difficulty ?? 'easy',
      startingStack: Number(params.stackBB ?? 100) * BIG_BLIND,
      bigBlind: BIG_BLIND,
    }),
    [params.opponents, params.difficulty, params.stackBB],
  );
  const coachEnabled = params.coach !== '0';
  const { state, isHumanTurn, advice, feedback, dismissFeedback, act, nextHand, restart } = usePokerGame(
    config,
    coachEnabled,
  );
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [showRankings, setShowRankings] = useState(false);

  const me = state.players[HUMAN];
  const opponents = state.players.slice(1);
  const handDone = state.phase !== 'betting';
  const showdown = handDone && Object.keys(state.handResults).length > 0;
  const winnerIds = new Set(state.results.flatMap((r) => r.winners));
  const winningCards = new Set<Card>(
    showdown ? [...winnerIds].flatMap((id) => state.handResults[id]?.cards ?? []) : [],
  );
  const pot = handDone ? state.results.reduce((t, r) => t + r.amount, 0) : potSize(state);
  const myHandLabel =
    me.hole.length === 0
      ? ''
      : state.board.length >= 3
        ? evaluateBest([...me.hole, ...state.board]).name
        : describeStartingHand(me.hole).split(' · ')[0];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.iconBtn}>
          <Text style={styles.iconText}>‹</Text>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.topTitle}>Mão #{state.handNumber}</Text>
          <Text style={styles.topSub}>
            Blinds {state.smallBlind}/{state.bigBlind} · IA {DIFF_PT[config.difficulty]}
          </Text>
        </View>
        <Pressable onPress={() => setShowRankings(true)} hitSlop={10} style={styles.iconBtn}>
          <Text style={[styles.iconText, { fontSize: 16 }]}>?</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.opponents}>
          {opponents.map((p) => (
            <Seat
              key={p.id}
              player={p}
              isDealer={state.dealer === p.id}
              isActing={state.phase === 'betting' && state.toAct === p.id}
              reveal={showdown && !p.folded}
              isWinner={handDone && winnerIds.has(p.id)}
              winningCards={winningCards}
            />
          ))}
        </View>

        <View style={styles.felt}>
          <Text style={styles.street}>{handDone ? (showdown ? 'Showdown' : 'Fim da mão') : STREET_PT[state.street]}</Text>
          <View style={styles.board}>
            {Array.from({ length: 5 }, (_, i) => state.board[i]).map((c, i) => (
              <PlayingCard
                key={c ?? `slot-${i}`}
                card={c}
                size="sm"
                highlighted={!!c && winningCards.has(c)}
                dimmed={showdown && !!c && !winningCards.has(c)}
              />
            ))}
          </View>
          <View style={styles.potPill}>
            <Text style={styles.potLabel}>POTE</Text>
            <Text style={styles.potValue}>{pot}</Text>
          </View>
        </View>

        <View style={[styles.hero, isHumanTurn && styles.heroActive]}>
          <View style={styles.heroCards}>
            {me.hole.map((c) => (
              <PlayingCard
                key={c}
                card={c}
                size="lg"
                highlighted={showdown && winningCards.has(c)}
                dimmed={me.folded}
              />
            ))}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.heroTop}>
              <Text style={styles.heroName}>Você</Text>
              {state.dealer === HUMAN && (
                <View style={styles.dealerBadge}>
                  <Text style={styles.dealerText}>D</Text>
                </View>
              )}
            </View>
            <Text style={styles.heroStack}>{me.stack}</Text>
            <Text style={styles.heroHand}>{me.folded ? 'Você desistiu' : myHandLabel}</Text>
            {me.bet > 0 && <Text style={styles.heroBet}>Apostado: {me.bet}</Text>}
          </View>
        </View>

        {feedback && <FeedbackToast feedback={feedback} onClose={dismissFeedback} />}

        {state.phase === 'betting' &&
          (isHumanTurn ? (
            <>
              {advice && <CoachPanel advice={advice} />}
              <ActionBar
                key={`${state.handNumber}-${state.street}-${state.currentBet}`}
                legal={legalActions(state, HUMAN)}
                pot={potSize(state)}
                currentBet={state.currentBet}
                myBet={me.bet}
                bigBlind={state.bigBlind}
                recommended={advice?.recommendation}
                onAct={act}
              />
            </>
          ) : (
            <Text style={styles.waiting}>
              {me.folded ? 'Assistindo o fim da mão…' : `Vez de ${state.players[state.toAct]?.name ?? '…'}`}
            </Text>
          ))}

        {handDone && <HandSummary state={state} onNext={nextHand} onRestart={restart} onExit={() => router.back()} />}
      </ScrollView>

      <HandRankingsModal visible={showRankings} onClose={() => setShowRankings(false)} />
    </View>
  );
}

function HandSummary({
  state, onNext, onRestart, onExit,
}: {
  state: GameState;
  onNext: () => void;
  onRestart: () => void;
  onExit: () => void;
}) {
  const name = (id: number) => (id === HUMAN ? 'Você' : state.players[id].name);
  const humanWon = state.results.some((r) => r.winners.includes(HUMAN));
  const gameOver = state.phase === 'gameOver';
  const busted = state.players[HUMAN].stack === 0;

  const title = gameOver
    ? busted
      ? 'Suas fichas acabaram'
      : 'Você limpou a mesa! 🏆'
    : humanWon
      ? 'Você venceu a mão'
      : 'Mão encerrada';

  return (
    <View style={styles.summary}>
      <Text style={[styles.summaryTitle, humanWon && !busted && { color: C.accent }]}>{title}</Text>
      {state.results.map((r, i) => (
        <Text key={i} style={styles.summaryLine}>
          {state.results.length > 1 && (
            <Text style={styles.summaryMuted}>{i === 0 ? 'Pote principal · ' : 'Pote lateral · '}</Text>
          )}
          <Text style={styles.summaryStrong}>{r.winners.map(name).join(' e ')}</Text>
          {r.winners.length > 1 ? ' dividem ' : r.winners[0] === HUMAN ? ' ganha ' : ' ganha '}
          <Text style={styles.summaryStrong}>{r.amount}</Text>
          {r.handName ? ` com ${r.handName}` : ' (os outros desistiram)'}
        </Text>
      ))}
      {gameOver ? (
        <View style={styles.summaryRow}>
          <Pressable onPress={onExit} style={[styles.summaryBtn, styles.summaryGhost, { flex: 1 }]}>
            <Text style={styles.summaryBtnText}>Configurar</Text>
          </Pressable>
          <Pressable onPress={onRestart} style={[styles.summaryBtn, styles.summaryPrimary, { flex: 1 }]}>
            <Text style={[styles.summaryBtnText, { color: C.onAccent }]}>Jogar de novo</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={onNext} style={[styles.summaryBtn, styles.summaryPrimary]}>
          <Text style={[styles.summaryBtnText, { color: C.onAccent }]}>Próxima mão</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  topBar: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: R.pill,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: C.text, fontSize: 22, fontWeight: '600', marginTop: -2 },
  topTitle: { color: C.text, fontSize: 15, fontWeight: '700' },
  topSub: { color: C.muted, fontSize: 12 },
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 16, gap: 16 },
  opponents: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 14, columnGap: 6, paddingTop: 4 },
  felt: {
    backgroundColor: C.felt,
    borderRadius: 120,
    borderWidth: 1,
    borderColor: C.feltBorder,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
    boxShadow: 'inset 0 0 40px rgba(0,0,0,0.45)',
  },
  street: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' },
  board: { flexDirection: 'row', gap: 6 },
  potPill: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: R.pill,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  potLabel: { color: 'rgba(255,255,255,0.55)', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  potValue: { color: C.text, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  hero: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    padding: 14,
    borderRadius: R.lg,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  heroActive: { borderColor: C.accent, boxShadow: `0 0 0 4px ${C.accentDim}` },
  heroCards: { flexDirection: 'row', gap: 6 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroName: { color: C.muted, fontSize: 13, fontWeight: '600' },
  heroStack: { color: C.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  heroHand: { color: C.accent, fontSize: 14, fontWeight: '600' },
  heroBet: { color: C.muted, fontSize: 12 },
  dealerBadge: {
    width: 18,
    height: 18,
    borderRadius: R.pill,
    backgroundColor: C.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealerText: { fontSize: 10, fontWeight: '800', color: C.bg },
  waiting: { color: C.muted, textAlign: 'center', paddingVertical: 18, fontSize: 14 },
  summary: {
    gap: 8,
    padding: 18,
    borderRadius: R.lg,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  summaryTitle: { color: C.text, fontSize: 20, fontWeight: '800', marginBottom: 2 },
  summaryLine: { color: C.muted, fontSize: 14, lineHeight: 20 },
  summaryMuted: { color: C.faint },
  summaryStrong: { color: C.text, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryBtn: { height: 50, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  summaryPrimary: { backgroundColor: C.accent },
  summaryGhost: { borderWidth: 1, borderColor: C.border },
  summaryBtnText: { color: C.text, fontSize: 16, fontWeight: '700' },
});
