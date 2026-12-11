import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';

type QuantityStepperProps = {
  value: number;
  onIncrement: () => void;
  onDecrement: () => void;
  size?: 'sm' | 'md';
  label?: string;
};

export function QuantityStepper({
  value,
  onIncrement,
  onDecrement,
  size = 'sm',
  label = 'Quantity',
}: QuantityStepperProps) {
  const compact = size === 'sm';

  return (
    <View
      style={[styles.wrap, compact ? styles.wrapSm : styles.wrapMd]}
      accessibilityLabel={`${label}, ${value}`}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        onPress={onDecrement}
        hitSlop={6}
        style={({ pressed }) => [
          styles.button,
          compact ? styles.buttonSm : styles.buttonMd,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="remove" size={compact ? 14 : 16} color={Colors.blueDark} />
      </Pressable>

      <Text style={[styles.value, compact ? styles.valueSm : styles.valueMd]}>{value}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        onPress={onIncrement}
        hitSlop={6}
        style={({ pressed }) => [
          styles.button,
          compact ? styles.buttonSm : styles.buttonMd,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="add" size={compact ? 14 : 16} color={Colors.blueDark} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: Radius.sm,
    backgroundColor: Colors.blueSoft,
    overflow: 'hidden',
  },
  wrapSm: {
    height: 30,
  },
  wrapMd: {
    height: 36,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSm: {
    width: 28,
    height: 28,
  },
  buttonMd: {
    width: 34,
    height: 34,
  },
  pressed: {
    backgroundColor: '#dbeafe',
  },
  value: {
    textAlign: 'center',
    fontFamily: Fonts.bold,
    color: Colors.blueDark,
  },
  valueSm: {
    minWidth: 22,
    fontSize: 12,
  },
  valueMd: {
    minWidth: 28,
    fontSize: 13.5,
  },
});
