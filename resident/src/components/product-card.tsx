import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Colors, Fonts, Radius } from '@/constants/theme';
import type { SampleProduct } from '@/lib/sample-catalog';

type ProductCardProps = {
  product: SampleProduct;
  favorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  compact?: boolean;
  quantity?: number;
  onAdd?: (product: SampleProduct) => void;
  onIncrement?: (id: string) => void;
  onDecrement?: (id: string) => void;
};

export function ProductCard({
  product,
  favorite = false,
  onToggleFavorite,
  compact = false,
  quantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
}: ProductCardProps) {
  const inCart = quantity > 0;

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View
        style={[
          styles.imageBox,
          compact ? styles.imageBoxCompact : styles.imageBoxWide,
          { backgroundColor: product.tint },
        ]}
      >
        <Text style={[styles.emoji, compact && styles.emojiCompact]}>{product.emoji}</Text>
      </View>

      <View style={[styles.body, compact && styles.bodyCompact]}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.unit}>{product.unit}</Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{product.price.toLocaleString('en-IN')}</Text>
          <Text style={styles.mrp}>₹{product.mrp.toLocaleString('en-IN')}</Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="star" size={11} color="#f59e0b" />
          <Text style={styles.rating}>{product.rating.toFixed(1)}</Text>
          <Text style={styles.reviews}>({product.reviews})</Text>
        </View>

        <View style={styles.sellerRow}>
          <Ionicons name="location-outline" size={11} color={Colors.muted} />
          <Text style={styles.seller} numberOfLines={1}>
            {product.seller} · {product.distance}
          </Text>
        </View>

        {onAdd && onIncrement && onDecrement ? (
          inCart ? (
            <View style={styles.inCartRow}>
              <View style={styles.inCartLabel}>
                <Ionicons name="checkmark-circle" size={14} color={Colors.green} />
                <Text style={styles.inCartText}>In cart</Text>
              </View>
              <QuantityStepper
                value={quantity}
                onIncrement={() => onIncrement(product.id)}
                onDecrement={() => onDecrement(product.id)}
                label={`${product.name} quantity`}
              />
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name} to cart`}
              onPress={() => onAdd(product)}
              style={({ pressed }) => [styles.addButton, pressed && styles.addPressed]}
            >
              <Ionicons name="add" size={15} color={Colors.blueDark} />
              <Text style={styles.addText}>Add to cart</Text>
            </Pressable>
          )
        ) : null}
      </View>

      {onToggleFavorite ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            favorite ? `Remove ${product.name} from saved items` : `Save ${product.name}`
          }
          onPress={() => onToggleFavorite(product.id)}
          style={styles.heart}
          hitSlop={8}
        >
          <Ionicons
            name={favorite ? 'heart' : 'heart-outline'}
            size={18}
            color={favorite ? '#e11d48' : Colors.faint}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 13,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 12,
    minHeight: 142,
  },
  cardCompact: {
    flexDirection: 'column',
    gap: 10,
    padding: 10,
    minHeight: 0,
  },
  imageBox: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  imageBoxWide: {
    width: 104,
    alignSelf: 'stretch',
  },
  imageBoxCompact: {
    height: 128,
    width: '100%',
  },
  emoji: {
    fontSize: 44,
  },
  emojiCompact: {
    fontSize: 64,
  },
  body: {
    flex: 1,
    gap: 2,
    paddingRight: 18,
  },
  bodyCompact: {
    paddingRight: 0,
    gap: 3,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 13.5,
    lineHeight: 18,
    color: Colors.ink,
  },
  unit: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 3,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 16.5,
    letterSpacing: -0.4,
    color: Colors.navy,
  },
  mrp: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  rating: {
    fontFamily: Fonts.medium,
    fontSize: 10.5,
    color: Colors.text,
  },
  reviews: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
  },
  seller: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  addButton: {
    marginTop: 8,
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: Colors.blueSoft,
  },
  addPressed: {
    backgroundColor: '#dbeafe',
  },
  addText: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.blueDark,
  },
  inCartRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inCartLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  inCartText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.greenDark,
  },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 4,
  },
});
