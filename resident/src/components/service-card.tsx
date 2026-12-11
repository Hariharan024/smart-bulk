import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

export type SampleService = {
  id: string;
  name: string;
  provider: string;
  emoji: string;
  tint: string;
  rating: number;
  reviews: number;
  from: number;
  unit: string;
};

export const SAMPLE_SERVICES: SampleService[] = [
  {
    id: 'cleaning',
    name: 'Deep home cleaning',
    provider: 'SparkleHome',
    emoji: '🧹',
    tint: '#e0f2fe',
    rating: 4.8,
    reviews: 214,
    from: 1499,
    unit: 'per visit',
  },
  {
    id: 'ac',
    name: 'AC service & repair',
    provider: 'CoolCare',
    emoji: '❄️',
    tint: '#dbeafe',
    rating: 4.7,
    reviews: 168,
    from: 599,
    unit: 'per unit',
  },
  {
    id: 'plumbing',
    name: 'Plumbing repairs',
    provider: 'FixIt Local',
    emoji: '🔧',
    tint: '#ede9fe',
    rating: 4.6,
    reviews: 97,
    from: 299,
    unit: 'per visit',
  },
];

export function ServiceCard({
  service,
  onBook,
}: {
  service: SampleService;
  onBook: (service: SampleService) => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.image, { backgroundColor: service.tint }]}>
          <Text style={styles.emoji}>{service.emoji}</Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {service.name}
          </Text>
          <Text style={styles.provider}>{service.provider}</Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={11} color="#f59e0b" />
            <Text style={styles.rating}>{service.rating.toFixed(1)}</Text>
            <Text style={styles.reviews}>({service.reviews} reviews)</Text>
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        <View>
          <Text style={styles.price}>₹{service.from.toLocaleString('en-IN')}</Text>
          <Text style={styles.unit}>{service.unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Book ${service.name} with ${service.provider}`}
          onPress={() => onBook(service)}
          style={({ pressed }) => [styles.book, pressed && styles.bookPressed]}
        >
          <Text style={styles.bookText}>Book Now</Text>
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
    padding: 14,
    gap: 14,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  image: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 27,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.ink,
  },
  provider: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  ratingRow: {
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
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    paddingTop: 12,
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
    paddingHorizontal: 14,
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
