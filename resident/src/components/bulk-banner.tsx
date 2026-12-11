import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Button } from '@/components/ui/button';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';

export function BulkBanner({ onPress }: { onPress: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;

  return (
    <View style={[styles.banner, wide ? styles.bannerWide : styles.bannerCompact]}>
      <View style={styles.left}>
        <View style={styles.iconCircle}>
          <Ionicons name="people" size={24} color={Colors.greenDark} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>Buy together, save together</Text>
          <Text style={styles.subtitle}>Join a bulk pool and get better prices with your neighbours.</Text>
        </View>
      </View>

      <View style={[styles.progressWrap, !wide && styles.progressWrapCompact]}>
        <View style={styles.progressHead}>
          <Text style={styles.progressText}>
            <Text style={styles.progressStrong}>32 bags</Text> pooled · 8 more needed
          </Text>
          <Text style={styles.progressPct}>32 / 40</Text>
        </View>
        <View style={styles.track}>
          <View style={styles.fill} />
        </View>
      </View>

      <View style={wide ? undefined : styles.ctaCompact}>
        <Button label="Explore bulk deals" variant="success" onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.greenSoft,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: Radius.lg,
    gap: 18,
    marginTop: 30,
  },
  bannerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
  },
  bannerCompact: {
    padding: 18,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1.1,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    letterSpacing: -0.3,
    color: Colors.greenDark,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: '#15803d',
  },
  progressWrap: {
    flex: 1,
    maxWidth: 360,
    gap: 7,
  },
  progressWrapCompact: {
    maxWidth: '100%',
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  progressText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.greenDark,
  },
  progressStrong: {
    fontFamily: Fonts.semibold,
  },
  progressPct: {
    fontFamily: Fonts.semibold,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  track: {
    height: 9,
    borderRadius: Radius.pill,
    backgroundColor: '#d1fae5',
    overflow: 'hidden',
  },
  fill: {
    width: '80%',
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.green,
  },
  ctaCompact: {
    alignSelf: 'stretch',
  },
});
