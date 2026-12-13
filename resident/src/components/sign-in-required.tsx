import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';

export function SignInRequired({
  title = 'Sign in to continue',
  message = 'Your community account links your orders, addresses and bulk pools.',
}: {
  title?: string;
  message?: string;
}) {
  const router = useRouter();

  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Ionicons name="person-circle-outline" size={34} color={Colors.blue} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        <Button label="Sign in" onPress={() => router.push('/login')} />
        <Button
          label="Create an account"
          variant="secondary"
          onPress={() => router.push('/register')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.4,
    color: Colors.ink,
  },
  message: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 460,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
});
