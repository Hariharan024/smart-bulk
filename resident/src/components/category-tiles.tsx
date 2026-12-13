import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Colors, Fonts, Layout, Radius } from '@/constants/theme';

export type CategoryTile = {
  slug: string;
  name: string;
  icon?: string | null;
};

type CategoryTilesProps = {
  categories: CategoryTile[];
  active: string | null;
  onSelect: (slug: string | null) => void;
};

export function CategoryTiles({ categories, active, onSelect }: CategoryTilesProps) {
  const { width } = useWindowDimensions();
  const columns = width >= Layout.wideBreakpoint ? 6 : width >= Layout.tabletBreakpoint ? 3 : 2;

  return (
    <View style={styles.grid}>
      {categories.map((category) => {
        const selected = active === category.slug;
        return (
          <View key={category.slug} style={{ width: `${100 / columns}%` }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`Filter by ${category.name}`}
              onPress={() => onSelect(selected ? null : category.slug)}
              style={[styles.tile, selected && styles.tileActive]}
            >
              <View style={styles.emojiBox}>
                <Text style={styles.emoji}>{category.icon || '🛒'}</Text>
              </View>
              <Text style={[styles.label, selected && styles.labelActive]} numberOfLines={1}>
                {category.name}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginTop: 6,
    marginBottom: -12,
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    marginHorizontal: 6,
    marginBottom: 12,
    minHeight: 62,
  },
  tileActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueSoft,
  },
  emojiBox: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 20,
  },
  label: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
  },
  labelActive: {
    color: Colors.blueDark,
    fontFamily: Fonts.semibold,
  },
});
