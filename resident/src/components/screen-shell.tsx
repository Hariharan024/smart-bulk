import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Colors, Layout } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

type ScreenShellProps = {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  search?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: () => void;
};

/**
 * One page frame for every resident screen: same header, footer and width.
 * Keeps navigation consistent between the storefront and the inner pages.
 */
export function ScreenShell({
  children,
  contentStyle,
  search,
  onSearchChange,
  onSearchSubmit,
}: ScreenShellProps) {
  const { user } = useAuth();
  const pinCode = user?.community?.pinCode ?? '600001';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <SiteHeader
          pinCode={pinCode}
          search={search}
          onSearchChange={onSearchChange}
          onSearchSubmit={onSearchSubmit}
        />
        <View style={[styles.page, contentStyle]}>{children}</View>
        <SiteFooter />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scroll: {
    flexGrow: 1,
    backgroundColor: Colors.canvas,
  },
  page: {
    width: '100%',
    maxWidth: Layout.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 8,
  },
});
