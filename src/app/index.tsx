import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlayingCard } from '@/components/cards/playing-card';
import { C, MAX_WIDTH, R } from '@/constants/poker-theme';
import { Difficulty } from '@/engine';

const DIFFICULTIES: { value: Difficulty; title: string; desc: string }[] = [
  { value: 'easy', title: 'Fácil', desc: 'Joga solto, paga demais e quase não blefa.' },
  { value: 'medium', title: 'Médio', desc: 'Segue a matemática básica e blefa pouco.' },
  { value: 'hard', title: 'Difícil', desc: 'Calcula odds, varia apostas, blefa e arma armadilhas.' },
];

const STACKS = [
  { bb: 50, label: '50 BB', desc: 'Rápido' },
  { bb: 100, label: '100 BB', desc: 'Padrão' },
  { bb: 200, label: '200 BB', desc: 'Profundo' },
];

export default function SetupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [opponents, setOpponents] = useState(3);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [stackBB, setStackBB] = useState(100);
  const [coach, setCoach] = useState(true);

  function start() {
    router.push({
      pathname: '/mesa',
      params: { opponents: String(opponents), difficulty, stackBB: String(stackBB), coach: coach ? '1' : '0' },
    });
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.hero}>
          <View style={styles.heroCards}>
            <View style={{ transform: [{ rotate: '-8deg' }] }}>
              <PlayingCard card="As" size="md" />
            </View>
            <View style={{ transform: [{ rotate: '8deg' }], marginLeft: -14 }}>
              <PlayingCard card="Ah" size="md" />
            </View>
          </View>
          <Text style={styles.title}>Poker Fácil</Text>
          <Text style={styles.subtitle}>
            Aprenda Texas Hold&apos;em jogando contra a IA, com um treinador que explica cada decisão.
          </Text>
        </View>

        <Section title="Adversários">
          <View style={styles.segment}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setOpponents(n)}
                style={[styles.segmentItem, opponents === n && styles.segmentOn]}>
                <Text style={[styles.segmentText, opponents === n && styles.segmentTextOn]}>{n}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Dificuldade da IA">
          <View style={{ gap: 8 }}>
            {DIFFICULTIES.map((d) => {
              const on = difficulty === d.value;
              return (
                <Pressable key={d.value} onPress={() => setDifficulty(d.value)} style={[styles.option, on && styles.optionOn]}>
                  <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{d.title}</Text>
                    <Text style={styles.optionDesc}>{d.desc}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Fichas iniciais">
          <View style={styles.segment}>
            {STACKS.map((s) => (
              <Pressable
                key={s.bb}
                onPress={() => setStackBB(s.bb)}
                style={[styles.segmentItem, stackBB === s.bb && styles.segmentOn]}>
                <Text style={[styles.segmentText, stackBB === s.bb && styles.segmentTextOn]}>{s.label}</Text>
                <Text style={styles.segmentHint}>{s.desc}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <View style={[styles.option, { alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>Treinador</Text>
            <Text style={styles.optionDesc}>Mostra sua chance de vencer, a jogada sugerida e avalia cada decisão.</Text>
          </View>
          <Switch
            value={coach}
            onValueChange={setCoach}
            trackColor={{ true: C.accent, false: C.surfaceAlt }}
            thumbColor={C.text}
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable onPress={start} style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}>
          <Text style={styles.ctaText}>Começar partida</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, gap: 28, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  hero: { alignItems: 'center', gap: 10 },
  heroCards: { flexDirection: 'row', marginBottom: 8 },
  title: { color: C.text, fontSize: 34, fontWeight: '800', letterSpacing: -1 },
  subtitle: { color: C.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 360 },
  sectionTitle: { color: C.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  segment: {
    flexDirection: 'row',
    backgroundColor: C.surface,
    borderRadius: R.md,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: C.border,
  },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: R.sm + 2, alignItems: 'center' },
  segmentOn: { backgroundColor: C.surfaceAlt, boxShadow: '0 1px 3px rgba(0,0,0,0.4)' },
  segmentText: { color: C.muted, fontSize: 15, fontWeight: '700' },
  segmentTextOn: { color: C.text },
  segmentHint: { color: C.faint, fontSize: 11, marginTop: 2 },
  option: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: R.lg,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  optionOn: { borderColor: C.accent, backgroundColor: C.accentDim },
  optionTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  optionDesc: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: R.pill,
    borderWidth: 2,
    borderColor: C.faint,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOn: { borderColor: C.accent },
  radioDot: { width: 10, height: 10, borderRadius: R.pill, backgroundColor: C.accent },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: 'rgba(10,12,16,0.92)',
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  cta: {
    width: '100%',
    maxWidth: MAX_WIDTH - 40,
    alignSelf: 'center',
    height: 56,
    borderRadius: R.md,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { color: C.onAccent, fontSize: 17, fontWeight: '800' },
});
