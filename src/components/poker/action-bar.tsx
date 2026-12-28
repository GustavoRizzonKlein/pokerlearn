import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { C, R } from '@/constants/poker-theme';
import { LegalActions, PlayerAction } from '@/engine';

type Props = {
  legal: LegalActions;
  pot: number;
  currentBet: number;
  myBet: number;
  bigBlind: number;
  /** Highlights the coach's recommended button. */
  recommended?: PlayerAction['type'];
  onAct: (a: PlayerAction) => void;
};

export function ActionBar({ legal, pot, currentBet, myBet, bigBlind, recommended, onAct }: Props) {
  const [raising, setRaising] = useState(false);
  // The parent remounts this component (via `key`) at every new decision, resetting this state.
  const [to, setTo] = useState(legal.minTo);

  const clamp = (v: number) => Math.min(legal.maxTo, Math.max(legal.minTo, Math.round(v)));
  const potAfterCall = pot + legal.toCall;
  const presets = [
    { label: 'Mín', value: legal.minTo },
    { label: '½ pote', value: myBet + legal.toCall + potAfterCall / 2 },
    { label: 'Pote', value: myBet + legal.toCall + potAfterCall },
    { label: 'All-in', value: legal.maxTo },
  ];
  const isBet = currentBet === 0;
  const glow = (t: PlayerAction['type']) => recommended === t && styles.recommended;

  if (raising) {
    return (
      <View style={styles.panel}>
        <View style={styles.raiseHeader}>
          <Text style={styles.raiseLabel}>{isBet ? 'Apostar' : 'Aumentar para'}</Text>
          <Text style={styles.raiseValue}>{to}</Text>
        </View>
        <View style={styles.stepper}>
          <StepButton label="−" onPress={() => setTo((v) => clamp(v - bigBlind))} />
          <View style={styles.track}>
            <View
              style={[
                styles.trackFill,
                { width: `${((to - legal.minTo) / Math.max(1, legal.maxTo - legal.minTo)) * 100}%` },
              ]}
            />
          </View>
          <StepButton label="+" onPress={() => setTo((v) => clamp(v + bigBlind))} />
        </View>
        <View style={styles.presets}>
          {presets.map((p) => {
            const v = clamp(p.value);
            return (
              <Pressable key={p.label} onPress={() => setTo(v)} style={[styles.preset, to === v && styles.presetOn]}>
                <Text style={[styles.presetText, to === v && styles.presetTextOn]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.row}>
          <Btn label="Voltar" kind="ghost" onPress={() => setRaising(false)} />
          <Btn
            label={to === legal.maxTo ? `All-in ${to}` : `${isBet ? 'Apostar' : 'Aumentar'} ${to}`}
            kind="primary"
            onPress={() => onAct({ type: 'raise', to })}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.panel, styles.row]}>
      <Btn label="Fold" kind="ghost" style={glow('fold')} onPress={() => onAct({ type: 'fold' })} />
      {legal.canCheck ? (
        <Btn label="Check" kind="secondary" style={glow('check')} onPress={() => onAct({ type: 'check' })} />
      ) : (
        <Btn label={`Call ${legal.toCall}`} kind="secondary" style={glow('call')} onPress={() => onAct({ type: 'call' })} />
      )}
      {legal.canRaise && (
        <Btn label={isBet ? 'Bet' : 'Raise'} kind="primary" style={glow('raise')} onPress={() => setRaising(true)} />
      )}
    </View>
  );
}

function Btn({
  label, kind, onPress, style,
}: {
  label: string;
  kind: 'primary' | 'secondary' | 'ghost';
  onPress: () => void;
  style?: object | false;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.btn, styles[kind], style, pressed && styles.pressed]}>
      <Text style={[styles.btnText, kind === 'primary' && styles.btnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function StepButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.step, pressed && styles.pressed]}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, height: 52, borderRadius: R.md, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: C.accent },
  secondary: { backgroundColor: C.surfaceAlt, borderWidth: 1, borderColor: C.border },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border },
  recommended: { outlineColor: C.warning, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  btnText: { color: C.text, fontSize: 16, fontWeight: '700' },
  btnTextPrimary: { color: C.onAccent },
  raiseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  raiseLabel: { color: C.muted, fontSize: 14, fontWeight: '600' },
  raiseValue: { color: C.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  step: {
    width: 40,
    height: 40,
    borderRadius: R.pill,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { color: C.text, fontSize: 20, fontWeight: '600' },
  track: { flex: 1, height: 6, borderRadius: R.pill, backgroundColor: C.surfaceAlt, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: C.accent },
  presets: { flexDirection: 'row', gap: 8 },
  preset: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: R.pill,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  presetOn: { backgroundColor: C.accentDim, borderColor: C.accent },
  presetText: { color: C.muted, fontSize: 13, fontWeight: '600' },
  presetTextOn: { color: C.accent },
});
