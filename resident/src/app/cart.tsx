import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import { ProductCard } from '@/components/product-card';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useCart, type CartItem } from '@/lib/cart';
import { productImageSource } from '@/lib/product-images';
import { fetchProducts } from '@/lib/products';
import type { ProductView } from '@/lib/types';

function money(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

export default function CartScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    items,
    totalItems,
    subtotal,
    mrpTotal,
    savings,
    loading,
    notice,
    dismissNotice,
    quantityFor,
    addItem,
    increment,
    decrement,
    removeItem,
  } = useCart();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const tablet = width >= 720;
  const [suggested, setSuggested] = useState<ProductView[]>([]);

  const pinCode = user?.community?.pinCode ?? '600001';
  const communityName = user?.community?.name ?? 'your community';
  const suggestionColumns = wide ? 3 : tablet ? 2 : 2;

  useEffect(() => {
    let active = true;
    fetchProducts({ pageSize: 6 })
      .then((page) => {
        if (active) setSuggested(page.items);
      })
      .catch(() => {
        /* Suggestions are optional. */
      });
    return () => {
      active = false;
    };
  }, []);

  const suggestions = suggested
    .filter((product) => !items.some((item) => item.product.id === product.id))
    .slice(0, 3);

  function goToCheckout() {
    if (!user) {
      router.push('/login');
      return;
    }
    router.push('/checkout');
  }

  return (
    <ScreenShell>
      <View style={styles.titleRow}>
        <View style={styles.titleCopy}>
          <Text style={styles.eyebrow}>Your basket</Text>
          <Text style={styles.title}>Your community cart</Text>
          <Text style={styles.lede}>
            {totalItems === 0
              ? 'Mix as many products as you need — one pooled delivery brings them all to your gate.'
              : `${totalItems} ${totalItems === 1 ? 'item' : 'items'} ready for your pooled delivery to ${communityName}.`}
          </Text>
        </View>

        {items.length > 0 ? (
          <View style={styles.deliveryPill}>
            <Ionicons name="location-outline" size={14} color={Colors.blueDark} />
            <Text style={styles.deliveryPillText}>PIN {pinCode}</Text>
          </View>
        ) : null}
      </View>

      {notice ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={Colors.danger} />
          <Text style={styles.noticeText}>{notice}</Text>
          <Pressable onPress={dismissNotice} hitSlop={8} accessibilityLabel="Dismiss">
            <Ionicons name="close" size={15} color={Colors.danger} />
          </Pressable>
        </View>
      ) : null}

      {loading && items.length === 0 ? (
        <Text style={styles.state}>Syncing your cart…</Text>
      ) : items.length === 0 ? (
        <>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="cart-outline" size={30} color={Colors.blue} />
            </View>
            <Text style={styles.emptyTitle}>Your cart is empty</Text>
            <Text style={styles.emptyText}>
              Add staples, fresh produce, dairy and household essentials. You can put as many
              different products as you like into one community order.
            </Text>
            <Button label="Browse products" onPress={() => router.push('/')} />
            <View style={styles.emptyNote}>
              <Ionicons name="people-outline" size={14} color={Colors.greenDark} />
              <Text style={styles.emptyNoteText}>
                Pooled with neighbours in {communityName} · free gate delivery
              </Text>
            </View>
          </View>

          {suggestions.length > 0 ? (
            <View style={styles.suggested}>
              <SectionHeading
                eyebrow="Popular picks"
                title="Start with these"
                subtitle="Fresh picks from the community catalogue."
              />
              <View style={styles.grid}>
                {suggestions.map((product) => (
                  <View
                    key={product.id}
                    style={[styles.cell, { width: `${100 / suggestionColumns}%` }]}
                  >
                    <ProductCard
                      product={product}
                      compact
                      quantity={quantityFor(product.id)}
                      onAdd={addItem}
                      onIncrement={increment}
                      onDecrement={decrement}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <View style={[styles.main, wide && styles.mainWide]}>
          <View style={styles.lines}>
            {items.map((item) => (
              <CartLine
                key={item.product.id}
                item={item}
                onIncrement={() => increment(item.product.id)}
                onDecrement={() => decrement(item.product.id)}
                onRemove={() => removeItem(item.product.id)}
              />
            ))}

            <View style={styles.deliveryNote}>
              <View style={styles.deliveryIcon}>
                <Ionicons name="cube-outline" size={19} color={Colors.greenDark} />
              </View>
              <View style={styles.deliveryCopy}>
                <Text style={styles.deliveryTitle}>One consolidated delivery</Text>
                <Text style={styles.deliveryText}>
                  Your items travel together to {communityName} · PIN {pinCode}. Delivery is free on
                  pooled community orders.
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.summaryWrap, wide && styles.summaryWrapWide]}>
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Order summary</Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Items ({totalItems})</Text>
                <Text style={styles.summaryValue}>{money(subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>MRP value</Text>
                <Text style={[styles.summaryValue, styles.summaryStrike]}>{money(mrpTotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Community savings</Text>
                <Text style={[styles.summaryValue, styles.summarySavings]}>− {money(savings)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Delivery</Text>
                <Text style={[styles.summaryValue, styles.summaryFree]}>Free</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{money(subtotal)}</Text>
              </View>

              {savings > 0 ? (
                <View style={styles.savingsChip}>
                  <Ionicons name="pricetag" size={13} color={Colors.greenDark} />
                  <Text style={styles.savingsChipText}>You save {money(savings)} vs MRP</Text>
                </View>
              ) : null}

              <Button
                label={user ? 'Proceed to checkout' : 'Sign in to checkout'}
                fullWidth
                onPress={goToCheckout}
              />
              <Button
                label="Continue shopping"
                variant="secondary"
                fullWidth
                onPress={() => router.push('/')}
              />

              <View style={styles.secureRow}>
                <Ionicons name="shield-checkmark-outline" size={14} color={Colors.muted} />
                <Text style={styles.secureText}>Simulated payment · no card details stored</Text>
              </View>
            </View>
          </View>
        </View>
      )}
    </ScreenShell>
  );
}

function CartLine({
  item,
  onIncrement,
  onDecrement,
  onRemove,
}: {
  item: CartItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
}) {
  const { product, quantity } = item;
  const [imageFailed, setImageFailed] = useState(false);
  const lineTotal = product.price * quantity;
  const imageSource = productImageSource(product);
  const showImage = Boolean(imageSource) && !imageFailed;

  return (
    <View style={styles.line}>
      <View style={styles.lineTop}>
        <View style={[styles.lineImage, { backgroundColor: product.tint }]}>
          {showImage && imageSource ? (
            <Image
              source={imageSource}
              style={styles.lineImageFill}
              contentFit="cover"
              transition={150}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <Text style={styles.lineEmoji}>{product.emoji}</Text>
          )}
        </View>

        <View style={styles.lineBody}>
          <Text style={styles.lineName} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={styles.lineMeta}>
            {product.brand ? `${product.brand} · ` : ''}
            {product.unit}
          </Text>
          <View style={styles.lineUnitPriceRow}>
            <Text style={styles.lineUnitPrice}>{money(product.price)}</Text>
            <Text style={styles.lineUnitLabel}>each</Text>
            {product.mrp > product.price ? (
              <Text style={styles.lineMrp}>{money(product.mrp)}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.linePriceCol}>
          <Text style={styles.lineTotal}>{money(lineTotal)}</Text>
          <Text style={styles.lineQtyLabel}>× {quantity}</Text>
        </View>
      </View>

      <View style={styles.lineBottom}>
        <QuantityStepper
          value={quantity}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
          size="md"
          label={`${product.name} quantity`}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${product.name} from cart`}
          onPress={onRemove}
          style={({ pressed }) => [styles.removeButton, pressed && styles.removePressed]}
        >
          <Ionicons name="trash-outline" size={14} color={Colors.danger} />
          <Text style={styles.removeText}>Remove</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 18,
    marginBottom: 20,
  },
  titleCopy: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: Colors.blue,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1,
    color: Colors.ink,
  },
  lede: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.muted,
    maxWidth: 620,
  },
  deliveryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: Colors.blueSoft,
    marginBottom: 3,
  },
  deliveryPillText: {
    fontFamily: Fonts.semibold,
    fontSize: 11.5,
    color: Colors.blueDark,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    marginBottom: 14,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 24,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
    marginBottom: 2,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 520,
    marginBottom: 8,
  },
  emptyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  emptyNoteText: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  suggested: {
    marginTop: 36,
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
  main: {
    gap: 20,
  },
  mainWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  lines: {
    flex: 1,
    gap: 14,
  },
  line: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 14,
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },
  lineImage: {
    width: 78,
    height: 78,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lineImageFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  lineEmoji: {
    fontSize: 38,
  },
  lineBody: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  lineName: {
    fontFamily: Fonts.semibold,
    fontSize: 14.5,
    lineHeight: 19,
    color: Colors.ink,
  },
  lineMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  lineUnitPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 4,
  },
  lineUnitPrice: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.navy,
  },
  lineUnitLabel: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  lineMrp: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  linePriceCol: {
    alignItems: 'flex-end',
    gap: 3,
  },
  lineTotal: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    letterSpacing: -0.3,
    color: Colors.navy,
  },
  lineQtyLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  lineBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
  },
  removePressed: {
    backgroundColor: Colors.dangerSoft,
  },
  removeText: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    color: Colors.danger,
  },
  deliveryNote: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.greenSoft,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: Radius.lg,
    padding: 14,
  },
  deliveryIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  deliveryCopy: {
    flex: 1,
    gap: 2,
  },
  deliveryTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.greenDark,
  },
  deliveryText: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: '#15803d',
  },
  summaryWrap: {
    width: '100%',
  },
  summaryWrapWide: {
    width: 350,
    flexShrink: 0,
  },
  summary: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    padding: 20,
    gap: 10,
  },
  summaryTitle: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    letterSpacing: -0.3,
    color: Colors.ink,
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
  },
  summaryValue: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.text,
  },
  summaryStrike: {
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  summarySavings: {
    color: Colors.greenDark,
    fontFamily: Fonts.semibold,
  },
  summaryFree: {
    color: Colors.greenDark,
    fontFamily: Fonts.semibold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.line,
    marginVertical: 4,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 2,
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.ink,
  },
  totalValue: {
    fontFamily: Fonts.extrabold,
    fontSize: 24,
    letterSpacing: -0.8,
    color: Colors.navy,
  },
  savingsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.greenSoft,
    marginBottom: 2,
  },
  savingsChipText: {
    fontFamily: Fonts.semibold,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 2,
  },
  secureText: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
});
