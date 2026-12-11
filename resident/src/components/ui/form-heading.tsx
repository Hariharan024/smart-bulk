import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

export function FormHeading({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: string;
  lede: string;
}) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.lede}>{lede}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 7,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: Colors.blue,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.9,
    color: Colors.navy,
  },
  lede: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: Colors.muted,
    maxWidth: 400,
  },
});
