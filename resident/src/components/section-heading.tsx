import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Colors, Fonts, Layout } from '@/constants/theme';

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
};

export function SectionHeading({ eyebrow, title, subtitle, action, onAction }: SectionHeadingProps) {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;

  return (
    <View style={[styles.wrap, wide && styles.wrapWide]}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action}
          onPress={onAction}
          style={styles.action}
        >
          <Text style={styles.actionText}>{action}</Text>
          <Ionicons name="arrow-forward" size={14} color={Colors.blue} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
    marginBottom: 16,
  },
  wrapWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
  },
  copy: {
    gap: 4,
    flexShrink: 1,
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
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.muted,
    maxWidth: 560,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  actionText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.blue,
  },
});
