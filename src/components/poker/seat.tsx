import { StyleSheet, Text, View } from 'react-native';

import { PlayingCard } from '@/components/cards/playing-card';
import { C, R } from '@/constants/poker-theme';
import { Card, Player } from '@/engine';

type Props = {
  player: Player;
  isDealer: boolean;
  isActing: boolean;
  reveal: boolean;
  isWinner: boolean;
  winningCards?: Set<Card>;
};

export function Seat({ player, isDealer, isActing, reveal, isWinner, winningCards }: Props) {
  const out = player.out;
  const folded = player.folded;
  return (
    <View style={[styles.seat, (out || folded) && styles.faded]}>
      <View style={[styles.avatar, isActing && styles.avatarActing, isWinner && styles.avatarWinner]}>
        <Text style={styles.initial}>{player.name[0]}</Text>
        {isDealer && (
          <View style={styles.dealer}>
            <Text style={styles.dealerText}>D</Text>
          </View>
        )}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      <Text style={styles.stack}>{out ? 'Fora' : player.stack}</Text>

      {!out && (
        <View style={styles.cards}>
          {player.hole.map((c) => (
            <PlayingCard
              key={c}
              card={c}
              size="xs"
              hidden={!reveal || folded}
              highlighted={reveal && winningCards?.has(c)}
            />
          ))}
        </View>
      )}

      <View style={[styles.pill, isActing && styles.pillActing]}>
        <Text style={[styles.pillText, isActing && styles.pillTextActing]} numberOfLines={1}>
          {isActing ? 'Pensando…' : (player.lastAction ?? ' ')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { width: 92, alignItems: 'center', gap: 4 },
  faded: { opacity: 0.4 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: R.pill,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.border,
  },
  avatarActing: { borderColor: C.accent, boxShadow: `0 0 0 4px ${C.accentDim}` },
  avatarWinner: { borderColor: C.warning },
  initial: { color: C.text, fontSize: 17, fontWeight: '700' },
  dealer: {
    position: 'absolute',
    right: -6,
    bottom: -4,
    width: 18,
    height: 18,
    borderRadius: R.pill,
    backgroundColor: C.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealerText: { fontSize: 10, fontWeight: '800', color: C.bg },
  name: { color: C.text, fontSize: 13, fontWeight: '600' },
  stack: { color: C.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  cards: { flexDirection: 'row', gap: 3, marginTop: 2 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: R.pill, maxWidth: 92 },
  pillActing: { backgroundColor: C.accentDim },
  pillText: { color: C.muted, fontSize: 11, fontWeight: '600' },
  pillTextActing: { color: C.accent },
});
