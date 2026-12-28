import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { C, R } from '@/constants/poker-theme';
import { CoachAdvice, CoachFeedback } from '@/engine';

const REC_PT = { fold: 'Fold', check: 'Check', call: 'Call', raise: 'Raise' } as const;

export function CoachPanel({ advice }: { advice: CoachAdvice }) {
  const [open, setOpen] = useState(true);
  const eq = Math.round(advice.equity * 100);
  const need = Math.round(advice.potOdds * 100);
  return (
    <Pressable onPress={() => setOpen((o) => !o)} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.kicker}>TREINADOR</Text>
        <Text style={styles.rec}>
          Sugestão: <Text style={styles.recStrong}>{REC_PT[advice.recommendation]}</Text>
          {advice.raiseTo ? ` ${advice.raiseTo}` : ''}
        </Text>
      </View>

      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${eq}%` }]} />
        {advice.toCall > 0 && <View style={[styles.marker, { left: `${need}%` }]} />}
      </View>
      <View style={styles.legend}>
        <Text style={styles.legendText}>
          Chance de vencer <Text style={styles.legendStrong}>{eq}%</Text>
        </Text>
        {advice.toCall > 0 && (
          <Text style={styles.legendText}>
            Precisa de <Text style={styles.legendStrong}>{need}%</Text>
          </Text>
        )}
      </View>

      {open && (
        <>
          <Text style={styles.reason}>{advice.reason}</Text>
          <Text style={styles.tip}>{advice.streetTip}</Text>
        </>
      )}
    </Pressable>
  );
}

const TONE = {
  good: { fg: C.accent, bg: C.accentDim, icon: '✓' },
  ok: { fg: C.warning, bg: C.warningDim, icon: '~' },
  bad: { fg: C.danger, bg: C.dangerDim, icon: '!' },
};

export function FeedbackToast({ feedback, onClose }: { feedback: CoachFeedback; onClose: () => void }) {
  const t = TONE[feedback.verdict];
  return (
    <Pressable onPress={onClose} style={[styles.toast, { backgroundColor: t.bg, borderColor: t.fg }]}>
      <View style={[styles.toastIcon, { backgroundColor: t.fg }]}>
        <Text style={styles.toastIconText}>{t.icon}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.toastTitle, { color: t.fg }]}>{feedback.title}</Text>
        <Text style={styles.toastText}>{feedback.message}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: R.lg,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 8,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: C.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  rec: { color: C.muted, fontSize: 13 },
  recStrong: { color: C.text, fontWeight: '700' },
  meter: { height: 8, borderRadius: R.pill, backgroundColor: C.surfaceAlt, overflow: 'visible' },
  meterFill: { height: '100%', borderRadius: R.pill, backgroundColor: C.accent },
  marker: { position: 'absolute', top: -3, width: 2, height: 14, backgroundColor: C.warning, borderRadius: 1 },
  legend: { flexDirection: 'row', justifyContent: 'space-between' },
  legendText: { color: C.muted, fontSize: 12 },
  legendStrong: { color: C.text, fontWeight: '700' },
  reason: { color: C.text, fontSize: 14, lineHeight: 20 },
  tip: { color: C.muted, fontSize: 12, lineHeight: 17 },
  toast: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: R.md,
    borderWidth: 1,
  },
  toastIcon: { width: 22, height: 22, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  toastIconText: { color: C.bg, fontWeight: '900', fontSize: 13 },
  toastTitle: { fontSize: 14, fontWeight: '700' },
  toastText: { color: C.text, fontSize: 13, lineHeight: 18 },
});
