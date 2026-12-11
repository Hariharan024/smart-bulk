import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.note} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={styles.icon} aria-hidden>
        !
      </Text>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
  },
  icon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    overflow: 'hidden',
    textAlign: 'center',
    lineHeight: 18,
    backgroundColor: Colors.danger,
    color: Colors.white,
    fontFamily: Fonts.bold,
    fontSize: 11,
  },
  text: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#991b1b',
  },
});
