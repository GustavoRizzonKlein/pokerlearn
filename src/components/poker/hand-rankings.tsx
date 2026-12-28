import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlayingCard } from '@/components/cards/playing-card';
import { C, R } from '@/constants/poker-theme';
import { Card } from '@/engine';

const RANKINGS: { name: string; desc: string; cards: Card[] }[] = [
  { name: 'Royal Flush', desc: 'A, K, Q, J e 10 do mesmo naipe', cards: ['Ah', 'Kh', 'Qh', 'Jh', 'Th'] },
  { name: 'Straight Flush', desc: 'Sequência do mesmo naipe', cards: ['9s', '8s', '7s', '6s', '5s'] },
  { name: 'Quadra', desc: 'Quatro cartas iguais', cards: ['Qc', 'Qd', 'Qh', 'Qs', '4d'] },
  { name: 'Full House', desc: 'Trinca + par', cards: ['8c', '8d', '8h', 'Kc', 'Ks'] },
  { name: 'Flush', desc: 'Cinco cartas do mesmo naipe', cards: ['Ad', 'Jd', '8d', '5d', '2d'] },
  { name: 'Sequência', desc: 'Cinco cartas em ordem', cards: ['Tc', '9d', '8h', '7s', '6c'] },
  { name: 'Trinca', desc: 'Três cartas iguais', cards: ['7c', '7d', '7h', 'Ks', '2d'] },
  { name: 'Dois Pares', desc: 'Dois pares diferentes', cards: ['Jc', 'Jd', '4h', '4s', 'Ac'] },
  { name: 'Um Par', desc: 'Duas cartas iguais', cards: ['Tc', 'Td', 'Kh', '6s', '3c'] },
  { name: 'Carta Alta', desc: 'Nenhuma combinação: vale a maior carta', cards: ['Ah', 'Jd', '8c', '5s', '2h'] },
];

export function HandRankingsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>Ranking das mãos</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.close}>Fechar</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>Da mais forte para a mais fraca</Text>
          <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 8 }}>
            {RANKINGS.map((r, i) => (
              <View key={r.name} style={styles.row}>
                <Text style={styles.index}>{i + 1}</Text>
                <View style={{ flex: 1, gap: 6 }}>
                  <View>
                    <Text style={styles.name}>{r.name}</Text>
                    <Text style={styles.desc}>{r.desc}</Text>
                  </View>
                  <View style={styles.cards}>
                    {r.cards.map((c) => (
                      <PlayingCard key={c} card={c} size="xs" />
                    ))}
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 480,
    maxHeight: '88%',
    backgroundColor: C.surface,
    borderRadius: R.xl,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    gap: 6,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: C.text, fontSize: 20, fontWeight: '800' },
  close: { color: C.accent, fontWeight: '700' },
  subtitle: { color: C.muted, fontSize: 13, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: R.md,
    backgroundColor: C.surfaceAlt,
  },
  index: { color: C.faint, fontSize: 15, fontWeight: '800', width: 18 },
  name: { color: C.text, fontSize: 15, fontWeight: '700' },
  desc: { color: C.muted, fontSize: 12 },
  cards: { flexDirection: 'row', gap: 4 },
});
