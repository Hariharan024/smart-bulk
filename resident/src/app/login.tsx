import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { Link, Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormHeading } from '@/components/ui/form-heading';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { ADMIN_CONSOLE_URL } from '@/lib/api';
import { DEMO_ACCOUNTS, DEMO_ADMIN, useAuth, type AdminSession } from '@/lib/auth';
import { isValidEmail } from '@/lib/validation';

type Role = 'RESIDENT' | 'ADMIN';

export default function LoginScreen() {
  const { user, signIn, signInAdmin } = useAuth();
  const router = useRouter();
  const [role, setRole] = useState<Role>('RESIDENT');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  if (user) return <Redirect href="/" />;

  function chooseRole(next: Role) {
    if (next === role) return;
    setRole(next);
    setError(null);
    setAdminSession(null);
    setIdentifier('');
    setPassword('');
  }

  async function submit() {
    setError(null);
    if (!identifier.trim()) {
      setError('Enter your username or email address.');
      return;
    }
    if (identifier.includes('@') && !isValidEmail(identifier)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password to continue.');
      return;
    }

    setBusy(true);
    try {
      if (role === 'ADMIN') {
        const session = await signInAdmin(identifier, password);
        setAdminSession(session);
      } else {
        await signIn(identifier, password);
        router.replace('/');
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Sign in failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function useDemo() {
    const demo = role === 'ADMIN' ? DEMO_ADMIN : DEMO_ACCOUNTS[0];
    setIdentifier(demo.email);
    setPassword(demo.password);
    setError(null);
    setAdminSession(null);
  }

  function openAdminConsole(token: string) {
    const target = `${ADMIN_CONSOLE_URL}/#token=${encodeURIComponent(token)}`;
    if (Platform.OS === 'web') {
      const browser = globalThis as { location?: { assign: (url: string) => void } };
      if (browser.location) {
        browser.location.assign(target);
        return;
      }
    }
    Linking.openURL(target).catch(() => {
      setError(`Open the admin console at ${ADMIN_CONSOLE_URL} and sign in.`);
    });
  }

  const demo = role === 'ADMIN' ? DEMO_ADMIN : DEMO_ACCOUNTS[0];

  return (
    <AuthShell
      headline={
        role === 'ADMIN'
          ? 'One console for the whole community.'
          : 'Welcome back to the neighbourhood.'
      }
      blurb={
        role === 'ADMIN'
          ? 'Sign in with an administrator account to manage communities, catalogue, pools, quotations and deliveries.'
          : "Sign in to see your community's pools, join a bulk buy, and follow every order from quotation to the gate."
      }
    >
      <View style={styles.form}>
        <View style={styles.roleTabs} accessibilityRole="tablist">
          <RoleTab
            label="Resident"
            icon="person-outline"
            active={role === 'RESIDENT'}
            onPress={() => chooseRole('RESIDENT')}
            disabled={busy}
          />
          <RoleTab
            label="Admin"
            icon="shield-checkmark-outline"
            active={role === 'ADMIN'}
            onPress={() => chooseRole('ADMIN')}
            disabled={busy}
          />
        </View>

        <FormHeading
          eyebrow={role === 'ADMIN' ? 'Admin access' : 'Resident access'}
          title="Sign in"
          lede={
            role === 'ADMIN'
              ? 'Administrator accounts open the web console; resident accounts shop in this app.'
              : 'Sign in with the username you chose or the email tied to your PIN-code community.'
          }
        />

        <FormError message={error} />

        {adminSession ? (
          <View style={styles.adminReady}>
            <View style={styles.adminReadyIcon}>
              <Ionicons name="shield-checkmark" size={26} color={Colors.greenDark} />
            </View>
            <Text style={styles.adminReadyTitle}>Admin verified</Text>
            <Text style={styles.adminReadyText}>
              {adminSession.user.name}, your administrator session is ready. Open the console to
              manage communities, campaigns and deliveries.
            </Text>
            <Button
              label="Open admin console"
              fullWidth
              onPress={() => openAdminConsole(adminSession.token)}
            />
            <Button
              label="Back to resident sign in"
              variant="secondary"
              fullWidth
              onPress={() => chooseRole('RESIDENT')}
            />
            <Text style={styles.adminReadyHint}>Console: {ADMIN_CONSOLE_URL}</Text>
          </View>
        ) : (
          <>
            <View style={styles.fields}>
              <TextField
                label={role === 'ADMIN' ? 'Email address' : 'Username or Email'}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder={role === 'ADMIN' ? 'admin@communitybuy.in' : 'priya or you@example.com'}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                textContentType="username"
                returnKeyType="next"
                hint={
                  role === 'ADMIN'
                    ? undefined
                    : 'Use the username you registered or your email address.'
                }
                editable={!busy}
              />
              <TextField
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
                editable={!busy}
              />
            </View>

            <Button
              label={busy ? 'Signing in…' : role === 'ADMIN' ? 'Sign in to admin' : 'Sign in'}
              onPress={submit}
              loading={busy}
              fullWidth
            />

            <View style={styles.demo}>
              <View style={styles.demoCopy}>
                <Text style={styles.demoLabel}>
                  Demo {role === 'ADMIN' ? 'administrator' : 'resident'}
                </Text>
                <Text style={styles.demoValue}>{demo.email}</Text>
                <Text style={styles.demoMeta}>Password · {demo.password}</Text>
              </View>
              <Button
                label="Fill demo"
                variant="secondary"
                size="sm"
                onPress={useDemo}
                disabled={busy}
              />
            </View>

            {role === 'RESIDENT' ? (
              <View style={styles.footer}>
                <Text style={styles.footerText}>New to the community?</Text>
                <Link href="/register" style={styles.footerLink}>
                  Create an account
                </Link>
              </View>
            ) : (
              <View style={styles.footer}>
                <Text style={styles.footerText}>Resident shopper?</Text>
                <Pressable onPress={() => chooseRole('RESIDENT')}>
                  <Text style={styles.footerLink}>Use resident sign in</Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </View>
    </AuthShell>
  );
}

function RoleTab({
  label,
  icon,
  active,
  onPress,
  disabled,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active, disabled }}
      accessibilityLabel={`${label} sign in`}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.roleTab,
        active && styles.roleTabActive,
        pressed && !active && styles.roleTabPressed,
      ]}
    >
      <Ionicons
        name={icon}
        size={15}
        color={active ? Colors.white : Colors.muted}
      />
      <Text style={[styles.roleTabText, active && styles.roleTabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 18,
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
  },
  roleTab: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.pill,
  },
  roleTabActive: {
    backgroundColor: Colors.navy,
  },
  roleTabPressed: {
    backgroundColor: Colors.line,
  },
  roleTabText: {
    fontFamily: Fonts.semibold,
    fontSize: 12.5,
    color: Colors.muted,
  },
  roleTabTextActive: {
    color: Colors.white,
  },
  fields: {
    gap: 14,
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.lineStrong,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  demoCopy: {
    flex: 1,
    gap: 2,
  },
  demoLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  demoValue: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.text,
  },
  demoMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    paddingTop: 2,
  },
  footerText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
  },
  footerLink: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.blue,
  },
  adminReady: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  adminReadyIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.greenSoft,
    marginBottom: 2,
  },
  adminReadyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
    color: Colors.ink,
  },
  adminReadyText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.muted,
    textAlign: 'center',
    marginBottom: 4,
  },
  adminReadyHint: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.faint,
  },
});
