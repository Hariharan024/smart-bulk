import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { PoolsSection } from '@/components/pools-section';
import { ScreenShell } from '@/components/screen-shell';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

const POOL_STEPS = [
  {
    icon: 'people-outline' as const,
    title: 'Join a pool',
    text: 'Pick a product pooled by your community and choose how many units you need.',
  },
  {
    icon: 'trending-up-outline' as const,
    title: 'Watch it fill',
    text: 'Every neighbour adds units. Once the pool reaches its target, the wholesale price unlocks.',
  },
  {
    icon: 'cube-outline' as const,
    title: 'One delivery',
    text: 'The supplier delivers the whole pooled order to your community gate at once.',
  },
];

export default function BulkScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Bulk deals"
        title="Pool with your neighbours"
        subtitle={
          user?.community
            ? `Open pools for ${user.community.name} · PIN ${user.community.pinCode}.`
            : 'Sign in with your community PIN to see the pools open around you.'
        }
        right={<Button label="How it works" variant="secondary" size="sm" onPress={() => router.push('/how')} />}
      />

      <View style={[styles.steps, wide && styles.stepsWide]}>
        {POOL_STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={styles.stepIcon}>
              <Ionicons name={step.icon} size={19} color={Colors.greenDark} />
            </View>
            <Text style={styles.stepIndex}>Step {index + 1}</Text>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepText}>{step.text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Open pools</Text>
        <Text style={styles.sectionText}>
          Join, update or leave a pool any time before its deadline. You only pay for the units you
          add.
        </Text>
        <PoolsSection />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  steps: {
    gap: 12,
    marginBottom: 10,
  },
  stepsWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  step: {
    flex: 1,
    gap: 4,
    padding: 16,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    backgroundColor: Colors.greenSoft,
  },
  stepIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    marginBottom: 5,
  },
  stepIndex: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.greenDark,
  },
  stepTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.ink,
  },
  stepText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: '#15803d',
  },
  section: {
    marginTop: 30,
    gap: 6,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    letterSpacing: -0.5,
    color: Colors.ink,
  },
  sectionText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.muted,
    marginBottom: 12,
    maxWidth: 700,
  },
});
