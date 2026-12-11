import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

type BrandMarkProps = {
  size?: number;
  tone?: 'blue' | 'light';
};

export function BrandMark({ size = 40, tone = 'blue' }: BrandMarkProps) {
  const background = tone === 'light' ? Colors.white : Colors.blue;
  const color = tone === 'light' ? Colors.blue : Colors.white;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: size * 0.26,
          backgroundColor: background,
        },
      ]}
    >
      <Text style={[styles.markText, { color, fontSize: size * 0.34 }]}>SB</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    fontFamily: Fonts.extrabold,
    letterSpacing: -0.4,
  },
});
