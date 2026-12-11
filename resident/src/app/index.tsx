import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BulkBanner } from '@/components/bulk-banner';
import { CategoryTiles } from '@/components/category-tiles';
import { Hero } from '@/components/hero';
import { ProductCard } from '@/components/product-card';
import { SectionHeading } from '@/components/section-heading';
import { SAMPLE_SERVICES, ServiceCard, type SampleService } from '@/components/service-card';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { formatCommunityPlace } from '@/lib/communities';
import { SAMPLE_PRODUCTS, filterProducts } from '@/lib/sample-catalog';

type Pool = {
  id: string;
  name: string;
  unit: string;
  emoji: string;
  community: string;
  pin: string;
  joined: number;
  target: number;
  price: number;
  mrp: number;
  closes: string;
};

const SAMPLE_POOLS: Pool[] = [
  {
    id: 'rice-pool',
    name: 'Sona Masoori Rice',
    unit: '25 kg bag',
    emoji: '🍚',
    community: 'Green Meadows',
    pin: '600001',
    joined: 32,
    target: 40,
    price: 1120,
    mrp: 1450,
    closes: '2 days',
  },
  {
    id: 'oil-pool',
    name: 'Sunflower Oil',
    unit: '5 L can',
    emoji: '🌻',
    community: 'Lakeview Residency',
    pin: '600042',
    joined: 18,
    target: 25,
    price: 655,
    mrp: 720,
    closes: '4 days',
  },
];

const HOW_IT_WORKS = [
  {
    icon: 'location-outline' as const,
    title: 'Set your PIN',
    detail: 'Your six-digit code joins you to the marketplace for your street or apartment.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Pool with neighbours',
    detail: 'Add essentials to a shared bulk pool. The larger the order, the better the price.',
  },
  {
    icon: 'cube-outline' as const,
    title: 'Pay & receive',
    detail: 'Suppliers quote on the pooled quantity and one delivery reaches your community.',
  },
];

export default function IndexScreen() {
  const { user, signOut } = useAuth();
  const { totalItems, quantityFor, addItem, increment, decrement } = useCart();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;
  const tablet = width >= Layout.tabletBreakpoint;

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({
    rice: true,
    milk: true,
  });
  const [notice, setNotice] = useState<string | null>(null);

  const results = useMemo(() => filterProducts(search, category), [search, category]);
  const columns = wide ? 3 : tablet ? 2 : 2;
  const serviceColumns = wide ? 3 : tablet ? 2 : 1;
  const pinCode = user?.community?.pinCode ?? '600001';

  function jump(section: string) {
    const doc = (
      globalThis as {
        document?: {
          getElementById: (id: string) =>
            | { scrollIntoView?: (options?: { behavior?: string; block?: string }) => void }
            | null;
        };
      }
    ).document;
    doc?.getElementById(section)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => ({ ...current, [id]: !current[id] }));
  }

  function clearFilters() {
    setSearch('');
    setCategory(null);
  }

  function joinPool(pool: Pool) {
    if (!user) {
      router.push('/login');
      return;
    }
    setNotice(
      `Sample pool: ${pool.name} is ${pool.joined} of ${pool.target} joined. Live joining and payments arrive in Module R4.`
    );
  }

  function bookService(service: SampleService) {
    setNotice(
      `Sample listing: ${service.name} by ${service.provider}. Booking opens in a later module.`
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <SiteHeader
          search={search}
          onSearchChange={setSearch}
          onSearchSubmit={() => jump('popular')}
          onJump={jump}
          cartCount={totalItems}
          pinCode={pinCode}
        />

        <View style={[styles.pageWidth, { paddingHorizontal: wide ? 24 : 16 }]}>
          {user ? (
            <View style={styles.accountBar}>
              <View style={styles.accountAvatar}>
                <Text style={styles.accountInitials}>
                  {user.name
                    .split(' ')
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join('')}
                </Text>
              </View>
              <View style={styles.accountCopy}>
                <Text style={styles.accountTitle}>Hi {user.name.split(' ')[0]}, welcome back</Text>
                <Text style={styles.accountMeta}>
                  {user.community
                    ? `${user.community.name} · PIN ${user.community.pinCode} · ${formatCommunityPlace(user.community)}`
                    : 'Administrator account'}
                </Text>
              </View>
              <Button label="Sign out" variant="secondary" size="sm" onPress={signOut} />
            </View>
          ) : null}

          {notice ? (
            <View style={styles.notice} accessibilityLiveRegion="polite">
              <Ionicons name="information-circle" size={18} color={Colors.blueDark} />
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss message"
                onPress={() => setNotice(null)}
                hitSlop={8}
              >
                <Ionicons name="close" size={16} color={Colors.blueDark} />
              </Pressable>
            </View>
          ) : null}

          <Hero onJump={jump} />

          <View nativeID="categories" style={styles.section}>
            <SectionHeading
              eyebrow="Browse the marketplace"
              title="Shop by category"
              subtitle="Staples, fresh produce and daily essentials from sellers around your community."
            />
            <CategoryTiles active={category} onSelect={setCategory} />
          </View>

          <View nativeID="popular" style={styles.section}>
            <SectionHeading
              eyebrow="Popular near you"
              title={search.trim() ? `Results for “${search.trim()}”` : 'Popular near you'}
              subtitle={`${results.length} of ${SAMPLE_PRODUCTS.length} essentials from sellers around you.`}
              action={search || category ? 'Clear filters' : undefined}
              onAction={search || category ? clearFilters : undefined}
            />

            {results.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="search-outline" size={26} color={Colors.faint} />
                <Text style={styles.emptyTitle}>Nothing matched that search</Text>
                <Text style={styles.emptyText}>
                  Try a different product or clear the category filter.
                </Text>
                <Button label="Clear filters" variant="secondary" size="sm" onPress={clearFilters} />
              </View>
            ) : (
              <View style={styles.grid}>
                {results.map((product) => (
                  <View
                    key={product.id}
                    style={[styles.cell, { width: `${100 / columns}%` }]}
                  >
                    <ProductCard
                      product={product}
                      compact
                      favorite={Boolean(favorites[product.id])}
                      onToggleFavorite={toggleFavorite}
                      quantity={quantityFor(product.id)}
                      onAdd={addItem}
                      onIncrement={increment}
                      onDecrement={decrement}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>

          <View nativeID="bulk" style={styles.section}>
            <BulkBanner onPress={() => jump('pools')} />

            <View nativeID="pools" style={styles.pools}>
              <SectionHeading
                eyebrow="Open bulk deals"
                title="Pools filling up near you"
                subtitle="Join neighbours already pooling this month's staples."
              />

              <View style={styles.poolGrid}>
                {SAMPLE_POOLS.map((pool) => (
                  <View
                    key={pool.id}
                    style={[styles.cell, { width: `${wide ? 50 : 100}%` }]}
                  >
                    <PoolCard pool={pool} onJoin={() => joinPool(pool)} />
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View nativeID="services" style={styles.section}>
            <SectionHeading
              eyebrow="Home help"
              title="Find trusted services"
              subtitle="Vetted local providers for the jobs around your home."
              action="View all"
              onAction={() => setNotice('The full services directory arrives in a later module.')}
            />

            <View style={styles.grid}>
              {SAMPLE_SERVICES.map((service) => (
                <View
                  key={service.id}
                  style={[styles.cell, { width: `${100 / serviceColumns}%` }]}
                >
                  <ServiceCard service={service} onBook={bookService} />
                </View>
              ))}
            </View>
          </View>

          <View nativeID="how" style={styles.section}>
            <View style={styles.howCard}>
              <SectionHeading
                eyebrow="How Smart Bulk works"
                title="One community. One pooled order."
                subtitle="A PIN turns neighbours into a buying group, and the group buys at wholesale."
              />
              <View style={styles.howGrid}>
                {HOW_IT_WORKS.map((step, index) => (
                  <View key={step.title} style={[styles.howStep, { width: `${100 / (wide ? 3 : 1)}%` }]}>
                    <View style={styles.howIcon}>
                      <Ionicons name={step.icon} size={20} color={Colors.blue} />
                    </View>
                    <Text style={styles.howIndex}>Step {index + 1}</Text>
                    <Text style={styles.howTitle}>{step.title}</Text>
                    <Text style={styles.howDetail}>{step.detail}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.joinCard}>
            <LinearGradient
              colors={['#1e40af', '#2563eb']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.joinGradient, !wide && styles.joinGradientCompact]}
            >
              <View style={styles.joinCopy}>
                <Text style={styles.joinTitle}>Start saving with your neighbours.</Text>
                <Text style={styles.joinText}>
                  Create an account with your community PIN and see the pools filling up around you.
                </Text>
              </View>
              <View style={[styles.joinActions, !wide && styles.joinActionsCompact]}>
                {user ? (
                  <Button
                    label="Browse the marketplace"
                    variant="light"
                    onPress={() => jump('popular')}
                  />
                ) : (
                  <>
                    <Link href="/register" asChild>
                      <Button label="Create an account" variant="light" />
                    </Link>
                    <Link href="/login" asChild>
                      <Pressable style={styles.joinLink} accessibilityRole="link">
                        <Text style={styles.joinLinkText}>I already have one</Text>
                        <Ionicons name="arrow-forward" size={14} color={Colors.white} />
                      </Pressable>
                    </Link>
                  </>
                )}
              </View>
            </LinearGradient>
          </View>
        </View>

        <SiteFooter />
      </ScrollView>
    </SafeAreaView>
  );
}

function PoolCard({ pool, onJoin }: { pool: Pool; onJoin: () => void }) {
  const pct = Math.round((pool.joined / pool.target) * 100);
  const remaining = pool.target - pool.joined;

  return (
    <View style={styles.poolCard}>
      <View style={styles.poolHead}>
        <View style={styles.poolEmojiBox}>
          <Text style={styles.poolEmoji}>{pool.emoji}</Text>
        </View>
        <View style={styles.poolCopy}>
          <Text style={styles.poolName}>{pool.name}</Text>
          <Text style={styles.poolMeta}>
            {pool.unit} · {pool.community} · {pool.pin}
          </Text>
        </View>
        <View style={styles.savingChip}>
          <Text style={styles.savingText}>
            {Math.round(((pool.mrp - pool.price) / pool.mrp) * 100)}% off
          </Text>
        </View>
      </View>

      <View style={styles.poolPriceRow}>
        <Text style={styles.poolPrice}>₹{pool.price.toLocaleString('en-IN')}</Text>
        <Text style={styles.poolMrp}>₹{pool.mrp.toLocaleString('en-IN')}</Text>
        <Text style={styles.poolUnit}>/ {pool.unit}</Text>
      </View>

      <View style={styles.progressHead}>
        <Text style={styles.progressText}>
          <Text style={styles.progressStrong}>{pool.joined} joined</Text> · {remaining} more needed
        </Text>
        <Text style={styles.progressPct}>{pct}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>

      <View style={styles.poolFooter}>
        <View style={styles.closesRow}>
          <Ionicons name="time-outline" size={13} color={Colors.muted} />
          <Text style={styles.closesText}>Closes in {pool.closes}</Text>
        </View>
        <Button label="Join pool" variant="success" size="sm" onPress={onJoin} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scroll: {
    flexGrow: 1,
    backgroundColor: Colors.canvas,
  },
  pageWidth: {
    width: '100%',
    maxWidth: Layout.contentMaxWidth,
    alignSelf: 'center',
    paddingBottom: 8,
  },
  accountBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    padding: 12,
    marginTop: 16,
    flexWrap: 'wrap',
  },
  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInitials: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: Colors.blueDark,
  },
  accountCopy: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  accountTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 13.5,
    color: Colors.ink,
  },
  accountMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.blueSoft,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: Radius.md,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginTop: 12,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.blueDark,
  },
  section: {
    marginTop: 40,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
    marginBottom: -16,
  },
  cell: {
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  empty: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
    textAlign: 'center',
  },
  pools: {
    marginTop: 26,
  },
  poolGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
    marginBottom: -16,
  },
  poolCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: Radius.lg,
    padding: 16,
    gap: 10,
  },
  poolHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  poolEmojiBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poolEmoji: {
    fontSize: 22,
  },
  poolCopy: {
    flex: 1,
    gap: 2,
  },
  poolName: {
    fontFamily: Fonts.semibold,
    fontSize: 14.5,
    color: Colors.ink,
  },
  poolMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  savingChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenSoft,
  },
  savingText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.greenDark,
  },
  poolPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  poolPrice: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.5,
    color: Colors.navy,
  },
  poolMrp: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  poolUnit: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  progressText: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.text,
  },
  progressStrong: {
    fontFamily: Fonts.semibold,
    color: Colors.greenDark,
  },
  progressPct: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    color: Colors.greenDark,
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.green,
  },
  poolFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  closesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  closesText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  howCard: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    padding: 22,
  },
  howGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
  },
  howStep: {
    paddingHorizontal: 8,
    gap: 4,
    marginBottom: 6,
  },
  howIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  howIndex: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.blue,
  },
  howTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.ink,
  },
  howDetail: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.muted,
    maxWidth: 320,
  },
  joinCard: {
    marginTop: 40,
  },
  joinGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    borderRadius: Radius.xl,
    paddingVertical: 30,
    paddingHorizontal: 34,
  },
  joinGradientCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    padding: 24,
    gap: 18,
  },
  joinCopy: {
    flex: 1,
    gap: 6,
    maxWidth: 620,
  },
  joinTitle: {
    fontFamily: Fonts.extrabold,
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: Colors.white,
  },
  joinText: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#dbeafe',
  },
  joinActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  joinActionsCompact: {
    flexWrap: 'wrap',
    gap: 12,
  },
  joinLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
  },
  joinLinkText: {
    fontFamily: Fonts.semibold,
    fontSize: 13.5,
    color: Colors.white,
  },
});
