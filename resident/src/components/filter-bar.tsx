import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

export type SortKey = 'relevance' | 'price_asc' | 'price_desc' | 'name';

export type FilterState = {
  minPrice: number | null;
  maxPrice: number | null;
  brand: string | null;
  sort: SortKey;
};

export const EMPTY_FILTERS: FilterState = {
  minPrice: null,
  maxPrice: null,
  brand: null,
  sort: 'relevance',
};

const PRICE_RANGES: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Any price', min: null, max: null },
  { label: 'Under ₹100', min: null, max: 100 },
  { label: '₹100–500', min: 100, max: 500 },
  { label: '₹500–1000', min: 500, max: 1000 },
  { label: '₹1000+', min: 1000, max: null },
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'price_asc', label: 'Price ↑' },
  { key: 'price_desc', label: 'Price ↓' },
  { key: 'name', label: 'Name' },
];

export function FilterBar({
  value,
  brands,
  onChange,
  onClear,
}: {
  value: FilterState;
  brands: string[];
  onChange: (next: FilterState) => void;
  onClear: () => void;
}) {
  const priceActive = value.minPrice !== null || value.maxPrice !== null;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Price</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {PRICE_RANGES.map((range) => {
            const active = value.minPrice === range.min && value.maxPrice === range.max;
            return (
              <Pressable
                key={range.label}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onChange({ ...value, minPrice: range.min, maxPrice: range.max })}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{range.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.row}>
        <Text style={styles.rowLabel}>Sort</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {SORTS.map((sort) => {
            const active = value.sort === sort.key;
            return (
              <Pressable
                key={sort.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onChange({ ...value, sort: sort.key })}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{sort.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {brands.length > 0 ? (
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Brand</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: value.brand === null }}
              onPress={() => onChange({ ...value, brand: null })}
              style={[styles.chip, value.brand === null && styles.chipActive]}
            >
              <Text style={[styles.chipText, value.brand === null && styles.chipTextActive]}>
                All brands
              </Text>
            </Pressable>
            {brands.map((brand) => {
              const active = value.brand === brand;
              return (
                <Pressable
                  key={brand}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onChange({ ...value, brand: active ? null : brand })}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{brand}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {priceActive || value.brand ? (
        <Pressable onPress={onClear} style={styles.clear} accessibilityRole="button">
          <Ionicons name="close-circle" size={15} color={Colors.blue} />
          <Text style={styles.clearText}>Clear filters</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowLabel: {
    width: 52,
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  chips: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueSoft,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.text,
  },
  chipTextActive: {
    color: Colors.blueDark,
    fontFamily: Fonts.semibold,
  },
  clear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  clearText: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.blue,
  },
});
