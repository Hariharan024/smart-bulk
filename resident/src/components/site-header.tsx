import { Ionicons } from '@expo/vector-icons';
import { Link, usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { BrandMark } from '@/components/ui/brand-mark';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';

type SiteHeaderProps = {
  search?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: () => void;
  pinCode?: string;
};

const NAV = [
  { label: 'Shop', href: '/' },
  { label: 'Bulk deals', href: '/bulk' },
  { label: 'Services', href: '/services' },
  { label: 'How it works', href: '/how' },
] as const;

export function SiteHeader({
  search: searchProp,
  onSearchChange,
  onSearchSubmit,
  pinCode = '600001',
}: SiteHeaderProps) {
  const { width } = useWindowDimensions();
  const { user, signOut } = useAuth();
  const { totalItems } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const wide = width >= Layout.wideBreakpoint;
  const compact = width < Layout.tabletBreakpoint;
  const signedIn = Boolean(user);
  const search = onSearchChange ? (searchProp ?? '') : localSearch;
  const initials = user
    ? user.name
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  function updateSearch(value: string) {
    if (onSearchChange) onSearchChange(value);
    else setLocalSearch(value);
  }

  function submitSearch() {
    if (onSearchSubmit) {
      onSearchSubmit();
      return;
    }
    const query = search.trim();
    router.push(query ? { pathname: '/', params: { q: query } } : '/');
  }

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function go(href: string) {
    setProfileOpen(false);
    router.push(href as never);
  }

  return (
    <View>
      <View style={styles.announcement}>
        <View style={[styles.announcementRow, styles.pageWidth]}>
          <View style={styles.announcementLeft}>
            <Ionicons name="megaphone" size={13} color="#f4c542" />
            <Text style={styles.announcementText} numberOfLines={1}>
              {compact
                ? 'Bulk pools open in Anna Nagar, Adyar & Velachery.'
                : 'Free community pools are open this week across Chennai. Join with your PIN code.'}
            </Text>
          </View>
          {!compact ? (
            <View style={styles.announcementLinks}>
              <Pressable onPress={() => go('/how')}>
                <Text style={styles.announcementLink}>Help</Text>
              </Pressable>
              <Pressable onPress={() => go(user ? '/orders' : '/login')}>
                <Text style={styles.announcementLink}>Track order</Text>
              </Pressable>
              <Pressable onPress={() => go('/bulk')}>
                <Text style={styles.announcementLink}>Offers</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.header}>
        <View style={[styles.headerRow, styles.pageWidth]}>
          <Link href="/" asChild>
            <Pressable style={styles.brand} accessibilityRole="link" accessibilityLabel="Smart Bulk home">
              <BrandMark size={38} />
              <Text style={styles.brandName}>Smart Bulk</Text>
            </Pressable>
          </Link>

          {wide ? (
            <View style={styles.nav}>
              {NAV.map((item) => {
                const active = isActive(item.href);
                return (
                  <Pressable
                    key={item.label}
                    accessibilityRole="link"
                    accessibilityState={{ selected: active }}
                    onPress={() => go(item.href)}
                    style={[styles.navItem, active && styles.navItemActive]}
                  >
                    <Text style={[styles.navText, active && styles.navTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {wide ? (
            <View style={styles.searchWrap}>
              <SearchBar
                search={search}
                onSearchChange={updateSearch}
                onSearchSubmit={submitSearch}
                pinCode={pinCode}
              />
            </View>
          ) : (
            <View style={styles.spacer} />
          )}

          <View style={styles.actions}>
            {user ? (
              <Pressable
                onPress={() => setProfileOpen(true)}
                style={({ pressed }) => [styles.profileButton, pressed && styles.profilePressed]}
                accessibilityRole="button"
                accessibilityLabel={`Profile menu for ${user.name}`}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </View>
                {wide ? (
                  <View style={styles.authCopy}>
                    <Text style={styles.authTop}>Hi, {user.name.split(' ')[0]}</Text>
                    <Text style={styles.authBottom}>My account</Text>
                  </View>
                ) : null}
                <Ionicons name="chevron-down" size={14} color={Colors.muted} />
              </Pressable>
            ) : (
              <Link href="/login" asChild>
                <Pressable
                  style={styles.authLink}
                  accessibilityRole="link"
                  accessibilityLabel="Login or register"
                >
                  <View style={styles.personIcon}>
                    <Ionicons name="person-outline" size={19} color={Colors.navy} />
                  </View>
                  <View style={styles.authCopy}>
                    <Text style={styles.authTop}>Login /</Text>
                    <Text style={styles.authBottom}>Register</Text>
                  </View>
                </Pressable>
              </Link>
            )}

            <Link href="/cart" asChild>
              <Pressable
                style={styles.cartLink}
                accessibilityRole="link"
                accessibilityLabel={`Cart, ${totalItems} ${totalItems === 1 ? 'item' : 'items'}`}
              >
                <Ionicons name="cart-outline" size={25} color={Colors.navy} />
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{totalItems}</Text>
                </View>
              </Pressable>
            </Link>
          </View>
        </View>

        {!wide ? (
          <View style={[styles.mobileSearch, styles.pageWidth]}>
            <SearchBar
              search={search}
              onSearchChange={updateSearch}
              onSearchSubmit={submitSearch}
              pinCode={pinCode}
            />
            <View style={styles.mobileNav}>
              {NAV.map((item) => {
                const active = isActive(item.href);
                return (
                  <Pressable key={item.label} onPress={() => go(item.href)}>
                    <Text style={[styles.mobileNavText, active && styles.navTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>

      {user ? (
        <Modal
          visible={profileOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setProfileOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setProfileOpen(false)}>
            <Pressable
              style={styles.profileCard}
              onPress={() => {}}
              accessibilityViewIsModal
              accessibilityLabel="Profile menu"
            >
              <View style={styles.profileCardHeader}>
                <View style={styles.profileAvatarLarge}>
                  <Text style={styles.profileAvatarLargeText}>{initials}</Text>
                </View>
                <View style={styles.profileCardCopy}>
                  <Text style={styles.profileCardName}>{user.name}</Text>
                  <Text style={styles.profileCardEmail}>{user.email}</Text>
                </View>
                <Pressable
                  onPress={() => setProfileOpen(false)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Close profile menu"
                  style={styles.profileClose}
                >
                  <Ionicons name="close" size={18} color={Colors.muted} />
                </Pressable>
              </View>

              <View style={styles.profileCommunity}>
                <Ionicons
                  name={user.community ? 'location-outline' : 'shield-checkmark-outline'}
                  size={14}
                  color={Colors.blueDark}
                />
                <Text style={styles.profileCommunityText}>
                  {user.community
                    ? `${user.community.name} · PIN ${user.community.pinCode}`
                    : 'Administrator account'}
                </Text>
              </View>

              <View style={styles.profileDivider} />

              <MenuItem icon="person-circle-outline" label="My profile" onPress={() => go('/profile')} />
              <MenuItem icon="receipt-outline" label="My orders" onPress={() => go('/orders')} />
              <MenuItem icon="location-outline" label="Addresses" onPress={() => go('/addresses')} />
              <MenuItem
                icon="cart-outline"
                label="My cart"
                count={totalItems}
                onPress={() => go('/cart')}
              />
              <MenuItem icon="storefront-outline" label="Continue shopping" onPress={() => go('/')} />

              <Pressable
                style={({ pressed }) => [
                  styles.menuItem,
                  styles.signOutItem,
                  pressed && styles.signOutPressed,
                ]}
                onPress={() => {
                  setProfileOpen(false);
                  signOut();
                }}
                accessibilityRole="button"
                accessibilityLabel="Sign out"
              >
                <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
                <Text style={[styles.menuItemText, styles.signOutText]}>Sign out</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

function MenuItem({
  icon,
  label,
  count,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  count?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count} items`}
    >
      <Ionicons name={icon} size={18} color={Colors.navy} />
      <Text style={styles.menuItemText}>{label}</Text>
      {count === undefined ? null : (
        <View style={styles.menuCount}>
          <Text style={styles.menuCountText}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

function SearchBar({
  search,
  onSearchChange,
  onSearchSubmit,
  pinCode,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  pinCode: string;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.search, focused && styles.searchFocused]}>
      <View style={styles.searchField}>
        <Ionicons name="search-outline" size={17} color={Colors.muted} />
        <TextInput
          accessibilityLabel="Search products"
          value={search}
          onChangeText={onSearchChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSearchSubmit}
          placeholder="Search products, staples and more…"
          placeholderTextColor={Colors.faint}
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>
      <View style={styles.pinDivider} />
      <View style={styles.pinChip}>
        <Ionicons name="location-outline" size={15} color={Colors.muted} />
        <Text style={styles.pinText}>PIN {pinCode}</Text>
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
    paddingVertical: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandName: {
    fontFamily: Fonts.extrabold,
    fontSize: 23,
    letterSpacing: -0.7,
    color: Colors.blue,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navItem: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  navItemActive: {
    backgroundColor: Colors.blueSoft,
  },
  navText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.text,
  },
  navTextActive: {
    color: Colors.blueDark,
    fontFamily: Fonts.semibold,
  },
  searchWrap: {
    flex: 1,
    maxWidth: 560,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.lineStrong,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    paddingLeft: 14,
    paddingRight: 6,
    minHeight: 46,
  },
  searchFocused: {
    borderColor: Colors.blue,
  },
  searchField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 8,
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    color: Colors.ink,
    outlineWidth: 0,
  },
  pinDivider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.line,
    marginHorizontal: 4,
  },
  pinChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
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
    gap: 18,
  },
  authLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  personIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authCopy: {
    gap: 0,
  },
  authTop: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  authBottom: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.navy,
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
  mobileSearch: {
    paddingTop: 10,
    paddingBottom: 2,
    gap: 10,
  },
  mobileNav: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    paddingBottom: 2,
  },
  mobileNavText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
    paddingHorizontal: 2,
    borderRadius: Radius.pill,
  },
  profilePressed: {
    opacity: 0.8,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 12.5,
    letterSpacing: 0.2,
    color: Colors.white,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    paddingTop: 84,
    paddingHorizontal: 16,
    paddingBottom: 24,
    backgroundColor: 'rgba(11, 31, 58, 0.45)',
  },
  profileCard: {
    width: '100%',
    maxWidth: 340,
    gap: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    backgroundColor: Colors.white,
    shadowColor: '#0b1f3a',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  profileCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileAvatarLarge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
  },
  profileAvatarLargeText: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.white,
  },
  profileCardCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  profileCardName: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    letterSpacing: -0.3,
    color: Colors.ink,
  },
  profileCardEmail: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
  },
  profileClose: {
    padding: 4,
    marginTop: -18,
    marginRight: -10,
  },
  profileCommunity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueSoft,
  },
  profileCommunityText: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.blueDark,
  },
  profileDivider: {
    height: 1,
    backgroundColor: Colors.line,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
  },
  menuItemPressed: {
    backgroundColor: Colors.surfaceAlt,
  },
  menuItemText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    color: Colors.text,
  },
  menuCount: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
  },
  menuCountText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.white,
  },
  signOutItem: {
    backgroundColor: Colors.dangerSoft,
  },
  signOutPressed: {
    backgroundColor: Colors.dangerLine,
  },
  signOutText: {
    color: Colors.danger,
  },
});
