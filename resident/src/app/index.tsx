import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { BulkBanner } from '@/components/bulk-banner';
import { CategoryTiles, type CategoryTile } from '@/components/category-tiles';
import { EMPTY_FILTERS, FilterBar, type FilterState } from '@/components/filter-bar';
import { Hero } from '@/components/hero';
import { PoolsSection } from '@/components/pools-section';
import { ProductCard } from '@/components/product-card';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { ServicesSection } from '@/components/services-section';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { fetchBrands, fetchCategories, fetchProducts } from '@/lib/products';
import type { ProductView } from '@/lib/types';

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

const PAGE_SIZE = 24;

export default function IndexScreen() {
  const { user, signOut } = useAuth();
  const { totalItems, quantityFor, addItem, increment, decrement } = useCart();
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string }>();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const tablet = width >= 720;
  const columns = wide ? 3 : 2;

  const [search, setSearch] = useState(params.q ?? '');
  const [category, setCategory] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<CategoryTile[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const pinCode = user?.community?.pinCode ?? '600001';
  const filtersActive =
    Boolean(search.trim()) ||
    Boolean(category) ||
    filters.brand !== null ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.sort !== 'relevance';

  useEffect(() => {
    setSearch(params.q ?? '');
  }, [params.q]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCategories(), fetchBrands()])
      .then(([categoryList, brandList]) => {
        if (!active) return;
        setCategories(
          categoryList.map((row) => ({ slug: row.slug, name: row.name, icon: row.icon }))
        );
        setBrands(brandList);
      })
      .catch(() => {
        // Categories are decorative; the product list still loads without them.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const handle = setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchProducts({
        search,
        category,
        brand: filters.brand,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        sort: filters.sort,
        pageSize: PAGE_SIZE,
      })
        .then((data) => {
          if (!active) return;
          setProducts(data.items);
          setTotal(data.total);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Could not load products.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [search, category, filters]);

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

  function clearFilters() {
    setSearch('');
    setCategory(null);
    setFilters(EMPTY_FILTERS);
  }

  function toggleFavorite(id: string) {
    setFavorites((current) => ({ ...current, [id]: !current[id] }));
  }

  function openProduct(product: ProductView) {
    router.push({ pathname: '/product/[id]', params: { id: product.id } });
  }

  async function buyNow(product: ProductView) {
    await addItem(product, 1);
    router.push('/checkout');
  }

  return (
    <ScreenShell
      search={search}
      onSearchChange={setSearch}
      onSearchSubmit={() => jump('popular')}
    >
      <Hero onJump={jump} />

      {user ? (
        <View style={styles.accountBar}>
          <View style={styles.accountAvatar}>
            <Text style={styles.accountInitials}>
              {user.name
                .split(' ')
                .filter(Boolean)
                .map((part) => part[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </Text>
          </View>
          <View style={styles.accountCopy}>
            <Text style={styles.accountTitle}>Hi {user.name.split(' ')[0]}, welcome back</Text>
            <Text style={styles.accountMeta}>
              {user.community
                ? `${user.community.name} · PIN ${user.community.pinCode}`
                : 'Administrator account'}
            </Text>
          </View>
          <Button label="My orders" variant="secondary" size="sm" onPress={() => router.push('/orders')} />
          <Button label="Sign out" variant="ghost" size="sm" onPress={signOut} />
        </View>
      ) : null}

      <View nativeID="categories" style={styles.section}>
        <SectionHeading
          eyebrow="Browse the marketplace"
          title="Shop by category"
          subtitle="Staples, fresh produce and daily essentials from sellers around your community."
          action={category ? 'Clear' : undefined}
          onAction={category ? () => setCategory(null) : undefined}
        />
        <CategoryTiles categories={categories} active={category} onSelect={setCategory} />
      </View>

      <View nativeID="popular" style={styles.section}>
        <SectionHeading
          eyebrow="Popular near you"
          title={search.trim() ? `Results for “${search.trim()}”` : 'Popular near you'}
          subtitle={
            loading
              ? 'Loading the community catalogue…'
              : `${total} of ${total} essentials${filtersActive ? ' match your filters' : ' from sellers around you'}.`
          }
          action={filtersActive ? 'Clear filters' : undefined}
          onAction={filtersActive ? clearFilters : undefined}
        />

        <FilterBar
          value={filters}
          brands={brands}
          onChange={setFilters}
          onClear={() => setFilters(EMPTY_FILTERS)}
        />

        {error ? (
          <View style={styles.empty}>
            <Ionicons name="cloud-offline-outline" size={26} color={Colors.danger} />
            <Text style={styles.emptyTitle}>Could not load products</Text>
            <Text style={styles.emptyText}>{error}</Text>
            <Button label="Retry" variant="secondary" size="sm" onPress={() => setFilters({ ...filters })} />
          </View>
        ) : loading && products.length === 0 ? (
          <Text style={styles.state}>Loading products…</Text>
        ) : products.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={26} color={Colors.faint} />
            <Text style={styles.emptyTitle}>Nothing matched that search</Text>
            <Text style={styles.emptyText}>Try a different product or clear the filters.</Text>
            <Button label="Clear filters" variant="secondary" size="sm" onPress={clearFilters} />
          </View>
        ) : (
          <View style={styles.grid}>
            {products.map((product) => (
              <View key={product.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
                <ProductCard
                  product={product}
                  compact
                  favorite={Boolean(favorites[product.id])}
                  onToggleFavorite={toggleFavorite}
                  quantity={quantityFor(product.id)}
                  onAdd={addItem}
                  onIncrement={increment}
                  onDecrement={decrement}
                  onBuy={buyNow}
                  onOpen={openProduct}
                />
              </View>
            ))}
          </View>
        )}

        {totalItems > 0 ? (
          <View style={styles.cartHint}>
            <Ionicons name="cart-outline" size={16} color={Colors.blueDark} />
            <Text style={styles.cartHintText}>
              {totalItems} {totalItems === 1 ? 'item' : 'items'} in your community cart
            </Text>
            <Button label="View cart" variant="ghost" size="sm" onPress={() => router.push('/cart')} />
          </View>
        ) : null}
      </View>

      <View nativeID="bulk" style={styles.section}>
        <BulkBanner onPress={() => router.push('/bulk')} />

        <View nativeID="pools" style={styles.pools}>
          <SectionHeading
            eyebrow="Open bulk deals"
            title="Pools filling up near you"
            subtitle="Join neighbours already pooling this month's staples."
            action="All pools"
            onAction={() => router.push('/bulk')}
          />
          <PoolsSection limit={2} />
        </View>
      </View>

      <View nativeID="services" style={styles.section}>
        <ServicesSection limit={3} />
      </View>

      <View nativeID="how" style={styles.section}>
        <View style={styles.howCard}>
          <SectionHeading
            eyebrow="How Smart Bulk works"
            title="One community. One pooled order."
            subtitle="A PIN turns neighbours into a buying group, and the group buys at wholesale."
            action="Learn more"
            onAction={() => router.push('/how')}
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
              <Button label="Browse the marketplace" variant="light" onPress={() => jump('popular')} />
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
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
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
  section: {
    marginTop: 40,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
    marginBottom: -16,
    marginTop: 16,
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
    marginTop: 16,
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
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 24,
  },
  cartHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginTop: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueSoft,
  },
  cartHintText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.blueDark,
  },
  pools: {
    marginTop: 26,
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
