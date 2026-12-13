import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { statusLabel } from '@/lib/types';

const TONES: Record<string, { bg: string; text: string; border: string }> = {
  PENDING: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  UNPAID: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  CONFIRMED: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  PAID: { bg: Colors.greenSoft, text: Colors.greenDark, border: '#bbf7d0' },
  PACKED: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  OUT_FOR_DELIVERY: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  DELIVERED: { bg: Colors.greenSoft, text: Colors.greenDark, border: '#bbf7d0' },
  CANCELLED: { bg: Colors.dangerSoft, text: Colors.danger, border: Colors.dangerLine },
  FAILED: { bg: Colors.dangerSoft, text: Colors.danger, border: Colors.dangerLine },
  REFUNDED: { bg: '#f5f3ff', text: '#6d28d9', border: '#ddd6fe' },
  SHIPPED: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  NEW: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  CONTACTED: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  SCHEDULED: { bg: '#f5f3ff', text: '#6d28d9', border: '#ddd6fe' },
  CLOSED: { bg: Colors.greenSoft, text: Colors.greenDark, border: '#bbf7d0' },
  OPEN: { bg: Colors.greenSoft, text: Colors.greenDark, border: '#bbf7d0' },
  QUORUM_REACHED: { bg: Colors.greenSoft, text: Colors.greenDark, border: '#bbf7d0' },
  ORDERED: { bg: Colors.blueSoft, text: Colors.blueDark, border: '#bfdbfe' },
  DRAFT: { bg: Colors.surfaceAlt, text: Colors.muted, border: Colors.line },
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = (status || '').toUpperCase();
  const tone = TONES[key] ?? { bg: Colors.surfaceAlt, text: Colors.muted, border: Colors.line };
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg, borderColor: tone.border }]}>
      <Text style={[styles.text, { color: tone.text }]}>{statusLabel(status)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
