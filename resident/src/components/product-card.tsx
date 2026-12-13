import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { productImageSource } from '@/lib/product-images';
import type { ProductView } from '@/lib/types';

type ProductCardProps = {
  product: ProductView;
  favorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  compact?: boolean;
  quantity?: number;
  onAdd?: (product: ProductView) => void;
  onIncrement?: (id: string) => void;
  onDecrement?: (id: string) => void;
  onBuy?: (product: ProductView) => void;
  onOpen?: (product: ProductView) => void;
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
  onBuy,
  onOpen,
}: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const inCart = quantity > 0;
  const imageSource = productImageSource(product);
  const showImage = Boolean(imageSource) && !imageFailed;

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <Pressable
        accessibilityRole={onOpen ? 'button' : undefined}
        accessibilityLabel={onOpen ? `View ${product.name}` : undefined}
        onPress={onOpen ? () => onOpen(product) : undefined}
        style={[
          styles.imageBox,
          compact ? styles.imageBoxCompact : styles.imageBoxWide,
          { backgroundColor: product.tint },
        ]}
      >
        {showImage && imageSource ? (
          <Image
            source={imageSource}
            style={styles.image}
            contentFit="cover"
            transition={200}
            accessibilityLabel={product.name}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text style={[styles.emoji, compact && styles.emojiCompact]}>{product.emoji}</Text>
        )}
      </Pressable>

      <View style={[styles.body, compact && styles.bodyCompact]}>
        <Pressable
          accessibilityRole={onOpen ? 'button' : undefined}
          onPress={onOpen ? () => onOpen(product) : undefined}
        >
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
        </Pressable>
        <Text style={styles.unit}>{product.unit}</Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{product.price.toLocaleString('en-IN')}</Text>
          {product.mrp > product.price ? (
            <Text style={styles.mrp}>₹{product.mrp.toLocaleString('en-IN')}</Text>
          ) : null}
        </View>

        {typeof product.rating === 'number' ? (
          <View style={styles.metaRow}>
            <Ionicons name="star" size={11} color="#f59e0b" />
            <Text style={styles.rating}>{product.rating.toFixed(1)}</Text>
            {typeof product.reviews === 'number' ? (
              <Text style={styles.reviews}>({product.reviews})</Text>
            ) : null}
          </View>
        ) : null}

        {product.seller ? (
          <View style={styles.sellerRow}>
            <Ionicons name="location-outline" size={11} color={Colors.muted} />
            <Text style={styles.seller} numberOfLines={1}>
              {product.seller}
              {product.distance ? ` · ${product.distance}` : ''}
            </Text>
          </View>
        ) : null}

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

        {onBuy ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Buy ${product.name} now`}
            onPress={() => onBuy(product)}
            style={({ pressed }) => [styles.buyButton, pressed && styles.buyPressed]}
          >
            <Ionicons name="flash-outline" size={14} color={Colors.white} />
            <Text style={styles.buyText}>Buy now</Text>
          </Pressable>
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
    overflow: 'hidden',
  },
  imageBoxWide: {
    width: 104,
    alignSelf: 'stretch',
  },
  imageBoxCompact: {
    height: 128,
    width: '100%',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
  buyButton: {
    marginTop: 6,
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: Radius.sm,
    backgroundColor: Colors.navy,
  },
  buyPressed: {
    opacity: 0.85,
  },
  buyText: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.white,
  },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 4,
  },
});
