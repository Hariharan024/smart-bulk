import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';

const STEPS = [
  {
    icon: 'location-outline' as const,
    title: 'Join with your PIN',
    text: 'Register with your six-digit PIN. Neighbours with the same code share a marketplace.',
  },
  {
    icon: 'cart-outline' as const,
    title: 'Shop or start a pool',
    text: 'Buy everyday essentials individually, or join a bulk pool for staples at wholesale prices.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Pool the demand',
    text: 'Each neighbour adds units. When the pool reaches its target, the better price unlocks.',
  },
  {
    icon: 'cube-outline' as const,
    title: 'One delivery, one gate',
    text: 'The supplier ships the whole pooled order together. You pay only for what you added.',
  },
];

const FAQ = [
  {
    q: 'Do I need a community to order?',
    a: 'You can browse without signing in. Orders, pools and saved addresses need a community account so deliveries can be grouped.',
  },
  {
    q: 'How does payment work in this prototype?',
    a: 'Payment is simulated. UPI and card options mark the order paid instantly, and cash on delivery keeps it unpaid until the courier arrives. No real money moves.',
  },
  {
    q: 'What happens if a pool does not fill?',
    a: 'The pool stays open until its deadline. You can leave any time before it is ordered, and you are not charged for units you did not confirm.',
  },
  {
    q: 'Can I cancel an order?',
    a: 'Yes, until it goes out for delivery. Any simulated payment is marked refunded when you cancel.',
  },
];

export default function HowScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="How it works"
        title="One community. One pooled order."
        subtitle="Smart Bulk turns a PIN code into a buying group, so neighbours can buy everyday essentials at wholesale prices."
        right={<Button label="Start shopping" size="sm" onPress={() => router.push('/')} />}
      />

      <View style={[styles.steps, wide && styles.stepsWide]}>
        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.stepHead}>
              <View style={styles.stepIcon}>
                <Ionicons name={step.icon} size={19} color={Colors.blue} />
              </View>
              <Text style={styles.stepNumber}>{String(index + 1).padStart(2, '0')}</Text>
            </View>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepText}>{step.text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.example}>
        <View style={styles.exampleCopy}>
          <Text style={styles.exampleEyebrow}>A real example</Text>
          <Text style={styles.exampleTitle}>40 bags of rice, one wholesale price.</Text>
          <Text style={styles.exampleText}>
            Forty neighbours each need a 25 kg bag. Individually, each pays ₹1,450. Pooled, the
            supplier quotes ₹1,120 a bag — a saving of ₹330 for every household, and one truck
            instead of forty trips.
          </Text>
        </View>
        <View style={styles.exampleNumbers}>
          <View style={styles.exampleCell}>
            <Text style={styles.exampleLabel}>Retail</Text>
            <Text style={styles.exampleValue}>₹1,450</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={Colors.greenDark} />
          <View style={styles.exampleCell}>
            <Text style={styles.exampleLabel}>Pooled</Text>
            <Text style={[styles.exampleValue, styles.exampleValueGreen]}>₹1,120</Text>
          </View>
          <View style={styles.savingChip}>
            <Text style={styles.savingText}>23% less</Text>
          </View>
        </View>
      </View>

      <View style={styles.faq}>
        <Text style={styles.faqTitle}>Questions, answered</Text>
        {FAQ.map((item) => (
          <View key={item.q} style={styles.faqItem}>
            <Text style={styles.faqQ}>{item.q}</Text>
            <Text style={styles.faqA}>{item.a}</Text>
          </View>
        ))}
      </View>

      <View style={styles.cta}>
        <Text style={styles.ctaTitle}>Ready to pool with your neighbours?</Text>
        <Text style={styles.ctaText}>
          Create an account with your community PIN, or sign in with a demo resident account.
        </Text>
        <View style={styles.ctaActions}>
          <Button label="Create an account" variant="light" onPress={() => router.push('/register')} />
          <Button label="Sign in" variant="ghost" onPress={() => router.push('/login')} />
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  steps: {
    gap: 12,
  },
  stepsWide: {
    flexDirection: 'row',
  },
  step: {
    flex: 1,
    gap: 5,
    padding: 18,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
    marginBottom: 6,
  },
  stepNumber: {
    fontFamily: Fonts.extrabold,
    fontSize: 22,
    letterSpacing: -1,
    color: Colors.line,
  },
  stepTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.ink,
  },
  stepText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.muted,
  },
  example: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 22,
    marginTop: 24,
    padding: 22,
    borderRadius: Radius.xl,
    backgroundColor: Colors.greenSoft,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  exampleCopy: {
    flex: 1,
    minWidth: 260,
    gap: 5,
  },
  exampleEyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: Colors.greenDark,
  },
  exampleTitle: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    letterSpacing: -0.6,
    color: Colors.ink,
  },
  exampleText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: '#15803d',
  },
  exampleNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  exampleCell: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
  },
  exampleLabel: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
  },
  exampleValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.navy,
  },
  exampleValueGreen: {
    color: Colors.greenDark,
  },
  savingChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenDark,
  },
  savingText: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    color: Colors.white,
  },
  faq: {
    marginTop: 34,
    gap: 12,
  },
  faqTitle: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    letterSpacing: -0.5,
    color: Colors.ink,
  },
  faqItem: {
    gap: 4,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  faqQ: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.ink,
  },
  faqA: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.muted,
  },
  cta: {
    marginTop: 30,
    gap: 6,
    padding: 24,
    borderRadius: Radius.xl,
    backgroundColor: Colors.navBar,
  },
  ctaTitle: {
    fontFamily: Fonts.extrabold,
    fontSize: 23,
    letterSpacing: -0.7,
    color: Colors.white,
  },
  ctaText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: '#c7d5e8',
  },
  ctaActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
});
