import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Button } from '@/components/ui/button';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';
import { productImageSource } from '@/lib/product-images';

const HERO_ITEMS = [
  {
    emoji: '🍚',
    name: 'Sona Masoori',
    productName: 'Sona Masoori Rice',
    price: '₹1,120',
    tint: '#fef3c7',
  },
  {
    emoji: '🌻',
    name: 'Sunflower oil',
    productName: 'Sunflower Oil',
    price: '₹655',
    tint: '#fef9c3',
  },
  {
    emoji: '🥛',
    name: 'Toned milk',
    productName: 'Milk',
    price: '₹52',
    tint: '#e0f2fe',
  },
  {
    emoji: '🥚',
    name: 'Farm eggs',
    productName: 'Eggs',
    price: '₹195',
    tint: '#ffedd5',
  },
];

export function Hero({ onJump }: { onJump: (section: string) => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;

  return (
    <LinearGradient
      colors={['#1e3a8a', '#1d4ed8', '#3b82f6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, wide ? styles.heroWide : styles.heroCompact]}
    >
      <View style={styles.copy}>
        <View style={styles.chip}>
          <Ionicons name="sparkles" size={12} color="#bfdbfe" />
          <Text style={styles.chipText}>Chennai&apos;s community marketplace</Text>
        </View>

        <Text style={[styles.headline, wide && styles.headlineWide]}>
          Everything you need, all in one place.
        </Text>
        <Text style={styles.lede}>
          Shop groceries, household staples and daily essentials with your community. The bigger
          the pool, the better the price — delivered together, to your gate.
        </Text>

        <View style={[styles.actions, !wide && styles.actionsCompact]}>
          <Button label="Start shopping" variant="light" onPress={() => onJump('popular')} />
          <Pressable
            accessibilityRole="button"
            onPress={() => onJump('bulk')}
            style={styles.secondaryLink}
          >
            <Text style={styles.secondaryLinkText}>Explore bulk deals</Text>
            <Ionicons name="arrow-forward" size={14} color={Colors.white} />
          </Pressable>
        </View>

        <View style={styles.trustRow}>
          <Trust icon="shield-checkmark-outline" label="PIN-verified neighbours" />
          <Trust icon="pricetag-outline" label="Wholesale prices" />
          <Trust icon="cash-outline" label="No card details stored" />
        </View>
      </View>

      <View style={[styles.visual, !wide && styles.visualCompact]}>
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.cardTitle}>Popular in your PIN</Text>
            </View>
            <Text style={styles.cardPin}>600001</Text>
          </View>

          <View style={styles.tileGrid}>
            {HERO_ITEMS.map((item) => {
              const imageSource = productImageSource({ name: item.productName });
              return (
                <View key={item.name} style={styles.tile}>
                  <View style={[styles.tileImage, { backgroundColor: item.tint }]}>
                    {imageSource ? (
                      <Image
                        source={imageSource}
                        style={styles.tileImageFill}
                        contentFit="cover"
                        transition={150}
                        accessibilityLabel={item.name}
                      />
                    ) : (
                      <Text style={styles.tileEmoji}>{item.emoji}</Text>
                    )}
                  </View>
                  <Text style={styles.tileName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.tilePrice}>{item.price}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.cardFoot}>
            <View style={styles.avatars}>
              {['PR', 'RM', 'MI'].map((initials) => (
                <View key={initials} style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
              ))}
              <View style={[styles.avatar, styles.avatarMore]}>
                <Text style={styles.avatarMoreText}>+12</Text>
              </View>
            </View>
            <Text style={styles.cardFootText}>neighbours shopping now</Text>
          </View>
        </View>

        <View style={styles.floatBadge}>
          <Ionicons name="trending-down" size={13} color={Colors.greenDark} />
          <Text style={styles.floatBadgeText}>Up to 23% below MRP</Text>
        </View>
      </View>
    </LinearGradient>
  );
}

function Trust({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={styles.trust}>
      <Ionicons name={icon} size={14} color="#bfdbfe" />
      <Text style={styles.trustText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
    marginTop: 20,
  },
  heroWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 44,
    paddingVertical: 44,
    paddingHorizontal: 44,
  },
  heroCompact: {
    paddingVertical: 26,
    paddingHorizontal: 20,
    gap: 26,
  },
  copy: {
    flex: 1,
    maxWidth: 620,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(191,219,254,0.25)',
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    letterSpacing: 0.3,
    color: '#dbeafe',
  },
  headline: {
    marginTop: 16,
    fontFamily: Fonts.extrabold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -1.4,
    color: Colors.white,
  },
  headlineWide: {
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -2,
  },
  lede: {
    marginTop: 14,
    maxWidth: 520,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: '#dbeafe',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 20,
    marginTop: 24,
  },
  actionsCompact: {
    gap: 14,
  },
  secondaryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
  },
  secondaryLinkText: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.white,
  },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 22,
  },
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustText: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: '#dbeafe',
  },
  visual: {
    width: 390,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visualCompact: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    // Leaves room for the floating price badge, which sits 28px above the card.
    marginTop: 22,
  },
  card: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: 16,
    shadowColor: '#0b1f3a',
    shadowOpacity: 0.18,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.green,
  },
  cardTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.navy,
  },
  cardPin: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.muted,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  tile: {
    width: '50%',
    paddingHorizontal: 5,
    marginBottom: 10,
    gap: 2,
  },
  tileImage: {
    height: 66,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  tileImageFill: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.md,
  },
  tileEmoji: {
    fontSize: 28,
  },
  tileName: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.text,
  },
  tilePrice: {
    fontFamily: Fonts.bold,
    fontSize: 12.5,
    color: Colors.navy,
  },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    paddingTop: 11,
  },
  avatars: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
    borderWidth: 2,
    borderColor: Colors.white,
    marginLeft: -7,
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 8.5,
    color: Colors.white,
  },
  avatarMore: {
    backgroundColor: Colors.blueSoft,
  },
  avatarMoreText: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    color: Colors.blueDark,
  },
  cardFootText: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  floatBadge: {
    position: 'absolute',
    left: 18,
    top: -28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    shadowColor: '#0b1f3a',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  floatBadgeText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.greenDark,
  },
});
