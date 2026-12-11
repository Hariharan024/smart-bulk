import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'light' | 'success' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

const palette: Record<Variant, { background: string; border: string; text: string; spinner: string }> = {
  primary: {
    background: Colors.blue,
    border: Colors.blue,
    text: Colors.white,
    spinner: Colors.white,
  },
  secondary: {
    background: Colors.white,
    border: Colors.lineStrong,
    text: Colors.text,
    spinner: Colors.blue,
  },
  light: {
    background: Colors.white,
    border: Colors.white,
    text: Colors.blue,
    spinner: Colors.blue,
  },
  success: {
    background: Colors.greenDark,
    border: Colors.greenDark,
    text: Colors.white,
    spinner: Colors.white,
  },
  ghost: {
    background: 'transparent',
    border: 'transparent',
    text: Colors.blue,
    spinner: Colors.blue,
  },
  danger: {
    background: 'transparent',
    border: Colors.dangerLine,
    text: Colors.danger,
    spinner: Colors.danger,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  accessibilityHint,
}: ButtonProps) {
  const colors = palette[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sizeSm : styles.sizeMd,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={colors.spinner} /> : null}
      <Text
        style={[
          styles.label,
          size === 'sm' ? styles.labelSm : styles.labelMd,
          { color: colors.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 20,
  },
  sizeMd: {
    minHeight: 48,
  },
  sizeSm: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: Radius.sm,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: Fonts.semibold,
  },
  labelMd: {
    fontSize: 15,
  },
  labelSm: {
    fontSize: 13,
  },
});
