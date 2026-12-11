import { Ionicons } from '@expo/vector-icons';
import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { BrandMark } from '@/components/ui/brand-mark';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';

type PageHeaderProps = {
  cartCount?: number;
  pinCode?: string;
  backLabel?: string;
  backHref?: Href;
};

export function PageHeader({
  cartCount = 0,
  pinCode = '600001',
  backLabel = 'Continue shopping',
  backHref = '/',
}: PageHeaderProps) {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;
  const compact = width < Layout.tabletBreakpoint;
  const narrow = width < 480;

  return (
    <View>
      <View style={styles.announcement}>
        <View style={[styles.announcementRow, styles.pageWidth]}>
          <View style={styles.announcementLeft}>
            <Ionicons name="shield-checkmark" size={13} color="#7dd3fc" />
            <Text style={styles.announcementText} numberOfLines={1}>
              {compact
                ? 'Secure community cart · free delivery to your gate.'
                : 'Secure community cart · aggregate with neighbours and save on delivery.'}
            </Text>
          </View>
          {!compact ? (
            <View style={styles.announcementLinks}>
              <Text style={styles.announcementLink}>Help</Text>
              <Text style={styles.announcementLink}>Track order</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.header}>
        <View style={[styles.headerRow, styles.pageWidth]}>
          <Link href="/" asChild>
            <Pressable
              style={styles.brand}
              accessibilityRole="link"
              accessibilityLabel="Smart Bulk home"
            >
              <BrandMark size={36} />
              <Text style={styles.brandName}>Smart Bulk</Text>
            </Pressable>
          </Link>

          {wide ? (
            <View style={styles.pinChip}>
              <Ionicons name="location-outline" size={14} color={Colors.muted} />
              <Text style={styles.pinText}>Delivering to PIN {pinCode}</Text>
            </View>
          ) : (
            <View style={styles.spacer} />
          )}

          <View style={styles.actions}>
            <Link href={backHref} asChild>
              <Pressable
                style={StyleSheet.flatten([styles.backLink, narrow && styles.backLinkCompact])}
                accessibilityRole="link"
                accessibilityLabel={backLabel}
              >
                <Ionicons name="arrow-back" size={15} color={Colors.navy} />
                {narrow ? null : <Text style={styles.backText}>{backLabel}</Text>}
              </Pressable>
            </Link>

            <Link href="/cart" asChild>
              <Pressable
                style={styles.cartLink}
                accessibilityRole="link"
                accessibilityLabel={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              >
                <Ionicons name="cart-outline" size={24} color={Colors.navy} />
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              </Pressable>
            </Link>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pageWidth: {
    width: '100%',
    maxWidth: Layout.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 24,
  },
  announcement: {
    backgroundColor: Colors.navBar,
  },
  announcementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 18,
    minHeight: 34,
  },
  announcementLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  announcementText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: '#dbe4f0',
  },
  announcementLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  announcementLink: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: '#dbe4f0',
  },
  header: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    minHeight: 64,
    paddingVertical: 9,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandName: {
    fontFamily: Fonts.extrabold,
    fontSize: 22,
    letterSpacing: -0.7,
    color: Colors.blue,
  },
  pinChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'center',
    maxWidth: 280,
    minHeight: 36,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  pinText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.muted,
  },
  spacer: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
  },
  backText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.navy,
  },
  backLinkCompact: {
    paddingHorizontal: 10,
  },
  cartLink: {
    padding: 4,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    fontFamily: Fonts.semibold,
    fontSize: 9.5,
    color: Colors.white,
  },
});
