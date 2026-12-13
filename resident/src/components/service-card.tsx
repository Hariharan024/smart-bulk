import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import type { ApiService } from '@/lib/types';

const CATEGORY_TINTS: Record<string, string> = {
  Cleaning: '#e0f2fe',
  Appliance: '#dbeafe',
  Repairs: '#ede9fe',
  Garden: '#dcfce7',
  Security: '#fef3c7',
  Moving: '#ffedd5',
};

const CATEGORY_ICONS: Record<string, string> = {
  Cleaning: '🧹',
  Appliance: '❄️',
  Repairs: '🔧',
  Garden: '🌿',
  Security: '🛡️',
  Moving: '📦',
};

export function ServiceCard({
  service,
  onBook,
}: {
  service: ApiService;
  onBook: (service: ApiService) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const tint = CATEGORY_TINTS[service.category] || '#eef2f7';
  const icon = CATEGORY_ICONS[service.category] || '🛠️';
  const rating = service.rating == null ? null : Number(service.rating);
  const showImage = Boolean(service.imageUrl) && !imageFailed;

  return (
    <View style={styles.card}>
      <View style={[styles.image, { backgroundColor: tint }]}>
        {showImage && service.imageUrl ? (
          <Image
            source={{ uri: service.imageUrl }}
            style={styles.imageFill}
            contentFit="cover"
            transition={180}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text style={styles.emoji}>{icon}</Text>
        )}
        <View style={styles.categoryChip}>
          <Text style={styles.categoryChipText}>{service.category}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {service.name}
        </Text>
        {service.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {service.description}
          </Text>
        ) : null}
        {rating ? (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={11} color="#f59e0b" />
            <Text style={styles.rating}>{rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.bottom}>
        <View>
          <Text style={styles.price}>₹{Number(service.basePrice).toLocaleString('en-IN')}</Text>
          <Text style={styles.unit}>{service.unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Book ${service.name}`}
          onPress={() => onBook(service)}
          style={({ pressed }) => [styles.book, pressed && styles.bookPressed]}
        >
          <Text style={styles.bookText}>Book now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 12,
    gap: 10,
  },
  image: {
    height: 120,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imageFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  emoji: {
    fontSize: 40,
  },
  categoryChip: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  categoryChipText: {
    fontFamily: Fonts.semibold,
    fontSize: 9.5,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color: Colors.blueDark,
  },
  body: {
    gap: 3,
    minHeight: 46,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    lineHeight: 18,
    color: Colors.ink,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.muted,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rating: {
    fontFamily: Fonts.medium,
    fontSize: 10.5,
    color: Colors.text,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    paddingTop: 10,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    letterSpacing: -0.3,
    color: Colors.navy,
  },
  unit: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  book: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: Colors.blueSoft,
  },
  bookPressed: {
    opacity: 0.8,
  },
  bookText: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.blueDark,
  },
});
