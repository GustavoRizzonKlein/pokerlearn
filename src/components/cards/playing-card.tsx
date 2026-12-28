import { StyleSheet, Text, View } from 'react-native';

import { C } from '@/constants/poker-theme';
import { Card, parseCard, SUIT_SYMBOL } from '@/engine';

type Size = 'xs' | 'sm' | 'md' | 'lg';

const DIM: Record<Size, { w: number; h: number; rank: number; suit: number; radius: number }> = {
  xs: { w: 26, h: 36, rank: 12, suit: 11, radius: 5 },
  sm: { w: 42, h: 58, rank: 16, suit: 18, radius: 8 },
  md: { w: 50, h: 70, rank: 19, suit: 22, radius: 9 },
  lg: { w: 64, h: 90, rank: 24, suit: 30, radius: 11 },
};

type Props = {
  card?: Card;
  size?: Size;
  /** Show the back of the card. */
  hidden?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
};

export function PlayingCard({ card, size = 'md', hidden, highlighted, dimmed }: Props) {
  const d = DIM[size];
  const box = { width: d.w, height: d.h, borderRadius: d.radius };

  if (!card) return <View style={[styles.slot, box]} />;
  if (hidden) {
    return (
      <View style={[styles.back, box, dimmed && styles.dimmed]}>
        <View style={[styles.backInner, { borderRadius: d.radius - 3 }]} />
      </View>
    );
  }

  const { rank, suit } = parseCard(card);
  const color = suit === 'h' || suit === 'd' ? C.cardRed : C.cardBlack;
  return (
    <View
      style={[styles.face, box, highlighted && styles.highlighted, dimmed && styles.dimmed]}
      accessibilityLabel={card}>
      <Text style={[styles.rank, { color, fontSize: d.rank }]}>{rank === 'T' ? '10' : rank}</Text>
      <Text style={[styles.suit, { color, fontSize: d.suit }]}>{SUIT_SYMBOL[suit]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    backgroundColor: C.cardFace,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
  },
  rank: { fontWeight: '700', letterSpacing: -0.5, lineHeight: undefined },
  suit: { marginTop: -2 },
  highlighted: {
    outlineColor: C.accent,
    outlineWidth: 2,
    outlineStyle: 'solid',
    outlineOffset: 2,
    transform: [{ translateY: -3 }],
  },
  dimmed: { opacity: 0.35 },
  back: {
    backgroundColor: '#232838',
    padding: 3,
    boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
  },
  backInner: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(61,220,151,0.35)',
    backgroundColor: '#1B2030',
  },
  slot: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.12)',
  },
});
