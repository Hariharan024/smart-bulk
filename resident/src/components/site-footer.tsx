import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { BrandMark } from '@/components/ui/brand-mark';
import { Colors, Fonts, Layout } from '@/constants/theme';

const LINKS = ['About us', 'Help center', 'Terms & conditions', 'Privacy policy', 'Contact us'];

export function SiteFooter() {
  const { width } = useWindowDimensions();
  const wide = width >= Layout.wideBreakpoint;

  return (
    <View style={styles.footer}>
      <View style={[styles.inner, wide ? styles.innerWide : styles.innerCompact]}>
        <View style={styles.brandBlock}>
          <View style={styles.brandRow}>
            <BrandMark size={36} />
            <Text style={styles.brandName}>Smart Bulk</Text>
          </View>
          <Text style={styles.tagline}>Shop. Save. Support local.</Text>
        </View>

        <View style={[styles.links, !wide && styles.linksCompact]}>
          {LINKS.map((link) => (
            <Text key={link} style={styles.link}>
              {link}
            </Text>
          ))}
        </View>

        <View style={styles.social}>
          <Text style={styles.socialLabel}>Follow us</Text>
          <View style={styles.socialRow}>
            {(['logo-facebook', 'logo-instagram', 'logo-youtube', 'logo-linkedin'] as const).map((icon) => (
              <View key={icon} style={styles.socialCircle}>
                <Ionicons name={icon} size={14} color={Colors.navy} />
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        <View style={[styles.bottomRow, wide && styles.bottomRowWide]}>
          <Text style={styles.copyright}>© 2026 Smart Bulk · Community-based bulk purchasing</Text>
          <Text style={styles.copyright}>Simulated payments · academic prototype</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: Colors.navBar,
    marginTop: 48,
  },
  inner: {
    width: '100%',
    maxWidth: Layout.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 30,
    gap: 22,
  },
  innerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  innerCompact: {
    alignItems: 'flex-start',
  },
  brandBlock: {
    gap: 5,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandName: {
    fontFamily: Fonts.extrabold,
    fontSize: 18,
    letterSpacing: -0.4,
    color: Colors.white,
  },
  tagline: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: '#93a4bd',
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 22,
  },
  linksCompact: {
    gap: 14,
  },
  link: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: '#dbe4f0',
  },
  social: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  socialLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: '#dbe4f0',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 7,
  },
  socialCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(219,228,240,0.16)',
  },
  bottomRow: {
    width: '100%',
    maxWidth: Layout.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 13,
    gap: 4,
  },
  bottomRowWide: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  copyright: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: '#7f91ab',
  },
});
