import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandPanel } from '@/components/brand-panel';
import { Colors, Fonts, Layout, Radius } from '@/constants/theme';

type AuthShellProps = {
  children: React.ReactNode;
  headline?: string;
  blurb?: string;
};

export function AuthShell({ children, headline, blurb }: AuthShellProps) {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;

  const card = (
    <View style={wide ? styles.cardWide : styles.cardCompact}>
      <Link href="/" asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Back to the marketplace"
          style={styles.backLink}
        >
          <Ionicons name="arrow-back" size={15} color={Colors.muted} />
          <Text style={styles.backText}>Back to marketplace</Text>
        </Pressable>
      </Link>
      {children}
    </View>
  );

  if (!wide) {
    return (
      <SafeAreaView style={styles.compactRoot} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.compactScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <BrandPanel compact headline={headline} blurb={blurb} />
            <View style={styles.compactSheet}>{card}</View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.wideRoot}>
      <View style={styles.row}>
        <View style={styles.brandSide}>
          <BrandPanel headline={headline} blurb={blurb} />
        </View>
        <ScrollView
          style={styles.formSide}
          contentContainerStyle={styles.formScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {card}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  wideRoot: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  brandSide: {
    flex: 0.92,
    minWidth: 400,
  },
  formSide: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  formScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 48,
  },
  cardWide: {
    width: '100%',
    maxWidth: Layout.formMaxWidth + 40,
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 34,
    paddingVertical: 30,
    gap: 20,
    shadowColor: '#0b1f3a',
    shadowOpacity: 0.06,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 3,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  backText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.muted,
  },
  compactRoot: {
    flex: 1,
    backgroundColor: Colors.navy,
  },
  compactScroll: {
    flexGrow: 1,
    backgroundColor: Colors.canvas,
  },
  compactSheet: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  cardCompact: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 20,
    paddingVertical: 22,
    gap: 18,
  },
});
