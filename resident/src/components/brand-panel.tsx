import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { BrandMark } from '@/components/ui/brand-mark';
import { Colors, Fonts, Radius } from '@/constants/theme';

type Point = { title: string; detail: string };

type BrandPanelProps = {
  headline?: string;
  blurb?: string;
  points?: Point[];
  footer?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

const DEFAULT_POINTS: Point[] = [
  {
    title: 'Shop with your PIN',
    detail: 'Your six-digit code places you in the right neighbourhood marketplace.',
  },
  {
    title: 'Pool the demand',
    detail: 'Neighbours combine orders until the pool unlocks wholesale pricing.',
  },
  {
    title: 'One delivery, one gate',
    detail: 'Suppliers quote, the best offer wins, and the order arrives together.',
  },
];

export function BrandPanel({
  headline = 'Wholesale prices, powered by your neighbours.',
  blurb = 'Smart Bulk turns a PIN code into a buying group. Shop local, pool the order and pay less on every delivery.',
  points = DEFAULT_POINTS,
  footer = 'PIN-grouped communities · simulated payments',
  compact = false,
  style,
}: BrandPanelProps) {
  return (
    <View style={[styles.panel, compact ? styles.panelCompact : styles.panelWide, style]}>
      <View style={styles.glowLarge} />
      <View style={styles.glowSmall} />
      <View style={styles.gridLineOne} />
      <View style={styles.gridLineTwo} />

      <View style={styles.brandRow}>
        <BrandMark size={compact ? 34 : 40} tone="light" />
        <View>
          <Text style={styles.brandName}>Smart Bulk</Text>
          <Text style={styles.brandSub}>Community marketplace</Text>
        </View>
      </View>

      <View style={compact ? styles.compactBody : styles.wideBody}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowDot} />
          <Text style={styles.eyebrow}>Buy together · save together</Text>
        </View>
        <Text style={[styles.headline, compact && styles.headlineCompact]}>{headline}</Text>
        <Text style={[styles.blurb, compact && styles.blurbCompact]}>{blurb}</Text>

        {!compact ? (
          <View style={styles.points}>
            {points.map((point, index) => (
              <View key={point.title} style={styles.point}>
                <View style={styles.pointIndexBox}>
                  <Text style={styles.pointIndex}>{String(index + 1).padStart(2, '0')}</Text>
                </View>
                <View style={styles.pointBody}>
                  <Text style={styles.pointTitle}>{point.title}</Text>
                  <Text style={styles.pointDetail}>{point.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {!compact ? <Text style={styles.footer}>{footer}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: Colors.navy,
    paddingHorizontal: 44,
    paddingVertical: 40,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  panelWide: {
    flex: 1,
    minHeight: '100%',
  },
  panelCompact: {
    paddingHorizontal: 22,
    paddingVertical: 24,
    gap: 18,
  },
  glowLarge: {
    position: 'absolute',
    right: -150,
    top: -170,
    width: 460,
    height: 460,
    borderRadius: 230,
    backgroundColor: 'rgba(26,86,219,0.28)',
  },
  glowSmall: {
    position: 'absolute',
    left: -110,
    bottom: -150,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(59,130,246,0.16)',
  },
  gridLineOne: {
    position: 'absolute',
    right: -60,
    bottom: 60,
    width: 420,
    height: 420,
    borderRadius: 210,
    borderWidth: 1,
    borderColor: 'rgba(148,197,255,0.18)',
  },
  gridLineTwo: {
    position: 'absolute',
    right: -10,
    bottom: 110,
    width: 320,
    height: 320,
    borderRadius: 160,
    borderWidth: 1,
    borderColor: 'rgba(148,197,255,0.1)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    zIndex: 1,
  },
  brandName: {
    fontFamily: Fonts.extrabold,
    fontSize: 17,
    letterSpacing: -0.4,
    color: Colors.white,
  },
  brandSub: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    letterSpacing: 0.3,
    color: '#9db4d6',
  },
  wideBody: {
    maxWidth: 560,
    paddingVertical: 36,
    zIndex: 1,
  },
  compactBody: {
    maxWidth: 640,
    zIndex: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7dd3fc',
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: '#93c5fd',
  },
  headline: {
    marginTop: 14,
    fontFamily: Fonts.extrabold,
    fontSize: 48,
    lineHeight: 51,
    letterSpacing: -1.8,
    color: Colors.white,
  },
  headlineCompact: {
    marginTop: 10,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -1,
  },
  blurb: {
    marginTop: 16,
    maxWidth: 440,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 24,
    color: '#c3d3ea',
  },
  blurbCompact: {
    marginTop: 9,
    fontSize: 13.5,
    lineHeight: 20,
  },
  points: {
    marginTop: 34,
    paddingTop: 26,
    borderTopWidth: 1,
    borderTopColor: 'rgba(195,211,234,0.18)',
    gap: 18,
  },
  point: {
    flexDirection: 'row',
    gap: 13,
  },
  pointIndexBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(59,130,246,0.24)',
  },
  pointIndex: {
    fontFamily: Fonts.bold,
    fontSize: 10.5,
    color: '#93c5fd',
  },
  pointBody: {
    flex: 1,
    gap: 3,
    paddingTop: 2,
  },
  pointTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.white,
  },
  pointDetail: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#a9bcd8',
  },
  footer: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    letterSpacing: 0.4,
    color: '#7f95b5',
    zIndex: 1,
  },
});
