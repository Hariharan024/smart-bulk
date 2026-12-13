import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ProductCard } from '@/components/product-card';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useCart } from '@/lib/cart';
import { productImageSource } from '@/lib/product-images';
import { fetchProduct, fetchProducts } from '@/lib/products';
import type { ProductView } from '@/lib/types';

function money(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

export default function ProductScreen() {
  const raw = useLocalSearchParams<{ id: string }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const { addItem, quantityFor, increment, decrement } = useCart();
  const [product, setProduct] = useState<ProductView | null>(null);
  const [related, setRelated] = useState<ProductView[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    setImageFailed(false);
    fetchProduct(id)
      .then(async (row) => {
        if (!active) return;
        setProduct(row);
        if (row.categorySlug) {
          const page = await fetchProducts({ category: row.categorySlug, pageSize: 6 });
          if (active) setRelated(page.items.filter((item) => item.id !== row.id).slice(0, 3));
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this product.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function addToCart() {
    if (!product) return;
    await addItem(product, quantity);
    setNotice(`${quantity} × ${product.name} added to your cart.`);
  }

  async function buyNow() {
    if (!product) return;
    await addItem(product, quantity);
    router.push('/checkout');
  }

  if (loading) {
    return (
      <ScreenShell>
        <Text style={styles.state}>Loading product…</Text>
      </ScreenShell>
    );
  }

  if (error || !product) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Catalogue"
          title="Product unavailable"
          subtitle={error ?? 'This product could not be found.'}
          onBack={() => router.push('/')}
          backLabel="Back to shop"
        />
        <Button label="Browse the catalogue" onPress={() => router.push('/')} />
      </ScreenShell>
    );
  }

  const savings = Math.max(0, product.mrp - product.price);
  const discount = product.mrp > product.price ? Math.round((savings / product.mrp) * 100) : 0;
  const inCart = quantityFor(product.id);
  const imageSource = productImageSource(product);
  const showImage = Boolean(imageSource) && !imageFailed;

  return (
    <ScreenShell>
      <PageTitle
        eyebrow={product.categoryName ?? 'Catalogue'}
        title={product.name}
        subtitle={`${product.brand ? `${product.brand} · ` : ''}${product.unit}`}
        onBack={() => router.push('/')}
        backLabel="Back to shop"
      />

      <View style={[styles.main, wide && styles.mainWide]}>
        <View style={[styles.gallery, { backgroundColor: product.tint }]}>
          {showImage && imageSource ? (
            <Image
              source={imageSource}
              style={styles.galleryImage}
              contentFit="cover"
              transition={220}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <Text style={styles.galleryEmoji}>{product.emoji}</Text>
          )}
          {discount > 0 ? (
            <View style={styles.discountChip}>
              <Text style={styles.discountText}>{discount}% off</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.details}>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{money(product.price)}</Text>
            {product.mrp > product.price ? (
              <Text style={styles.mrp}>{money(product.mrp)}</Text>
            ) : null}
            <Text style={styles.unit}>/ {product.unit}</Text>
          </View>

          {savings > 0 ? (
            <View style={styles.savingChip}>
              <Ionicons name="pricetag" size={13} color={Colors.greenDark} />
              <Text style={styles.savingText}>You save {money(savings)} vs MRP</Text>
            </View>
          ) : null}

          {product.description ? (
            <Text style={styles.description}>{product.description}</Text>
          ) : (
            <Text style={styles.description}>
              Sourced for your community and delivered together with your neighbours&apos; orders.
            </Text>
          )}

          <View style={styles.buyRow}>
            <QuantityStepper
              value={quantity}
              size="md"
              onIncrement={() => setQuantity((value) => Math.min(99, value + 1))}
              onDecrement={() => setQuantity((value) => Math.max(1, value - 1))}
              label={`${product.name} quantity`}
            />
            {inCart > 0 ? (
              <View style={styles.inCartPill}>
                <Ionicons name="checkmark-circle" size={14} color={Colors.greenDark} />
                <Text style={styles.inCartText}>{inCart} already in cart</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actions}>
            <Button label="Add to cart" fullWidth onPress={() => void addToCart()} />
            <Button label="Buy now" variant="success" fullWidth onPress={() => void buyNow()} />
          </View>

          {notice ? (
            <View style={styles.notice} accessibilityLiveRegion="polite">
              <Ionicons name="checkmark-circle" size={16} color={Colors.greenDark} />
              <Text style={styles.noticeText}>{notice}</Text>
              <Pressable onPress={() => setNotice(null)} hitSlop={8} accessibilityLabel="Dismiss">
                <Ionicons name="close" size={15} color={Colors.greenDark} />
              </Pressable>
            </View>
          ) : null}

          <View style={styles.trust}>
            <TrustRow icon="cube-outline" text="One pooled delivery to your community gate" />
            <TrustRow icon="shield-checkmark-outline" text="Simulated payment · no card details stored" />
            <TrustRow icon="refresh-outline" text="Cancel any time before your order ships" />
          </View>
        </View>
      </View>

      {related.length > 0 ? (
        <View style={styles.related}>
          <SectionHeading
            eyebrow="More in this aisle"
            title="You may also need"
            subtitle={`Other items in ${product.categoryName ?? 'this category'}.`}
          />
          <View style={styles.grid}>
            {related.map((item) => (
              <View key={item.id} style={[styles.cell, { width: wide ? '33.333%' : '100%' }]}>
                <ProductCard
                  product={item}
                  compact
                  quantity={quantityFor(item.id)}
                  onAdd={addItem}
                  onIncrement={increment}
                  onDecrement={decrement}
                  onOpen={(row) =>
                    router.push({ pathname: '/product/[id]', params: { id: row.id } })
                  }
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </ScreenShell>
  );
}

function TrustRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.trustRow}>
      <Ionicons name={icon} size={15} color={Colors.muted} />
      <Text style={styles.trustText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 30,
  },
  main: {
    gap: 20,
  },
  mainWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 32,
  },
  gallery: {
    width: '100%',
    maxWidth: 480,
    aspectRatio: 4 / 3,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  galleryImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  galleryEmoji: {
    fontSize: 110,
  },
  discountChip: {
    position: 'absolute',
    top: 14,
    left: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenDark,
  },
  discountText: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    color: Colors.white,
  },
  details: {
    flex: 1,
    gap: 12,
    minWidth: 280,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  price: {
    fontFamily: Fonts.extrabold,
    fontSize: 32,
    letterSpacing: -1,
    color: Colors.navy,
  },
  mrp: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  unit: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
  },
  savingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenSoft,
  },
  savingText: {
    fontFamily: Fonts.semibold,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: Colors.muted,
  },
  buyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 2,
  },
  inCartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inCartText: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    maxWidth: 520,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.greenSoft,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.greenDark,
  },
  trust: {
    gap: 8,
    paddingTop: 6,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  trustText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
  },
  related: {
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
});
