import { Link, Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { FormHeading } from '@/components/ui/form-heading';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import {
  formatCommunityPlace,
  lookupCommunity,
  type Community,
} from '@/lib/communities';
import {
  isValidEmail,
  isValidPhone,
  normalisePhone,
  normaliseUsername,
  passwordProblem,
  usernameProblem,
} from '@/lib/validation';

const EMPTY_FORM = {
  name: '',
  username: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  pin: '',
  address: '',
};

type FieldKey = keyof typeof EMPTY_FORM;

export default function RegisterScreen() {
  const { user, signUp } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [community, setCommunity] = useState<Community | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinLookupFailed, setPinLookupFailed] = useState(false);

  useEffect(() => {
    if (form.pin.length !== 6) {
      setCommunity(null);
      setCheckingPin(false);
      setPinLookupFailed(false);
      return;
    }

    let active = true;
    setCheckingPin(true);
    lookupCommunity(form.pin)
      .then((found) => {
        if (!active) return;
        setCommunity(found);
        setPinLookupFailed(false);
      })
      .catch(() => {
        if (!active) return;
        setCommunity(null);
        setPinLookupFailed(true);
      })
      .finally(() => {
        if (active) setCheckingPin(false);
      });

    return () => {
      active = false;
    };
  }, [form.pin]);

  if (user) return <Redirect href="/" />;

  function update(key: FieldKey, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setError(null);
  }

  async function submit() {
    setError(null);
    const nextErrors: Partial<Record<FieldKey, string>> = {};

    if (form.name.trim().length < 2) nextErrors.name = 'Tell us your full name.';

    const usernameIssue = usernameProblem(form.username);
    if (usernameIssue) nextErrors.username = usernameIssue;

    if (!isValidEmail(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';
    }

    const passwordIssue = passwordProblem(form.password);
    if (passwordIssue) nextErrors.password = passwordIssue;
    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Re-enter your password.';
    } else if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (form.address.trim().length < 5) {
      nextErrors.address = 'Enter your delivery address.';
    } else if (form.address.trim().length > 240) {
      nextErrors.address = 'Keep the address under 240 characters.';
    }

    if (!/^\d{6}$/.test(form.pin)) nextErrors.pin = 'Enter the 6-digit PIN code.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setBusy(true);
    try {
      await signUp({
        name: form.name,
        username: normaliseUsername(form.username),
        email: form.email,
        phone: normalisePhone(form.phone),
        password: form.password,
        confirmPassword: form.confirmPassword,
        pinCode: form.pin,
        address: form.address,
      });
      router.replace('/');
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Could not create the account.'
      );
    } finally {
      setBusy(false);
    }
  }

  const showNewCommunity =
    form.pin.length === 6 && !community && !checkingPin && !pinLookupFailed;

  return (
    <AuthShell
      headline="Join your community's buying group."
      blurb="Your PIN code is your introduction. Residents with the same PIN pool demand, compare supplier quotes and share one delivery."
    >
      <View style={styles.form}>
        <FormHeading
          eyebrow="Create an account"
          title="Join Smart Bulk"
          lede="Two minutes now, wholesale prices on every pooled order."
        />

        <FormError message={error} />

        <View style={styles.fields}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionLabel}>Account details</Text>
            <View style={styles.sectionLine} />
          </View>

          <TextField
            label="Full name"
            value={form.name}
            onChangeText={(value) => update('name', value)}
            placeholder="Priya Raman"
            autoComplete="name"
            textContentType="name"
            error={errors.name}
            editable={!busy}
          />

          <TextField
            label="Username"
            value={form.username}
            onChangeText={(value) => update('username', value.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 30))}
            placeholder="priya_raman"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            hint="Letters, numbers and underscores. You can sign in with this or your email."
            error={errors.username}
            editable={!busy}
          />

          <View style={styles.row}>
            <TextField
              label="Email address"
              value={form.email}
              onChangeText={(value) => update('email', value)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              error={errors.email}
              editable={!busy}
              containerStyle={styles.half}
            />
            <TextField
              label="Mobile number"
              value={form.phone}
              onChangeText={(value) => update('phone', value.replace(/[^\d+ ]/g, '').slice(0, 14))}
              placeholder="98765 43210"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              error={errors.phone}
              editable={!busy}
              containerStyle={styles.half}
            />
          </View>

          <TextField
            label="Password"
            value={form.password}
            onChangeText={(value) => update('password', value)}
            placeholder="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            hint="Use at least 8 characters, including a letter and a number."
            error={errors.password}
            editable={!busy}
          />

          <TextField
            label="Confirm password"
            value={form.confirmPassword}
            onChangeText={(value) => update('confirmPassword', value)}
            placeholder="Re-enter your password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            error={errors.confirmPassword}
            editable={!busy}
          />

          <View style={styles.sectionHead}>
            <Text style={styles.sectionLabel}>Community & delivery</Text>
            <View style={styles.sectionLine} />
          </View>

          <TextField
            label="PIN code"
            value={form.pin}
            onChangeText={(value) => update('pin', value.replace(/\D/g, '').slice(0, 6))}
            placeholder="600001"
            keyboardType="number-pad"
            maxLength={6}
            hint="The six-digit PIN shared by your apartment or street."
            error={errors.pin}
            editable={!busy}
            inputStyle={styles.pinInput}
          />

          {community ? (
            <View style={styles.communityCard} accessibilityLiveRegion="polite">
              <View style={styles.communityBadge}>
                <Text style={styles.communityCheck}>✓</Text>
              </View>
              <View style={styles.communityCopy}>
                <Text style={styles.communityLabel}>Community found</Text>
                <Text style={styles.communityName}>{community.name}</Text>
                <Text style={styles.communityMeta}>
                  {community.area ? `${formatCommunityPlace(community)} · ` : ''}
                  {community.state}
                </Text>
              </View>
              <Text style={styles.communityPin}>{community.pinCode}</Text>
            </View>
          ) : null}

          {showNewCommunity ? (
            <View style={styles.newCommunityCard} accessibilityLiveRegion="polite">
              <View style={styles.newCommunityBadge}>
                <Text style={styles.newCommunityMark}>+</Text>
              </View>
              <View style={styles.communityCopy}>
                <Text style={styles.newCommunityLabel}>New community</Text>
                <Text style={styles.communityName}>Community {form.pin}</Text>
                <Text style={styles.communityMeta}>
                  We'll create this PIN group and make you its first member.
                </Text>
              </View>
            </View>
          ) : null}

          <TextField
            label="Delivery address"
            value={form.address}
            onChangeText={(value) => update('address', value)}
            placeholder="Flat 4B, Green Meadows, Anna Nagar, Chennai"
            autoComplete="street-address"
            textContentType="fullStreetAddress"
            multiline
            numberOfLines={3}
            hint="House or flat number, street and area — one complete address."
            error={errors.address}
            editable={!busy}
          />
        </View>

        <Button
          label={busy ? 'Creating account…' : 'Create account'}
          onPress={submit}
          loading={busy}
          fullWidth
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already registered?</Text>
          <Link href="/login" style={styles.footerLink}>
            Sign in instead
          </Link>
        </View>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 18,
  },
  fields: {
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  half: {
    flex: 1,
    minWidth: 170,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  sectionLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.line,
  },
  pinInput: {
    fontFamily: Fonts.semibold,
    fontSize: 20,
    letterSpacing: 6,
    textAlign: 'center',
  },
  communityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    backgroundColor: Colors.greenSoft,
  },
  communityBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.green,
  },
  communityCheck: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.white,
  },
  communityCopy: {
    flex: 1,
    gap: 1,
  },
  communityLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 9.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.greenDark,
  },
  communityName: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.ink,
  },
  communityMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  communityPin: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    letterSpacing: 1,
    color: Colors.greenDark,
  },
  newCommunityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.blueTint,
    backgroundColor: Colors.blueSoft,
  },
  newCommunityBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
  },
  newCommunityMark: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.white,
  },
  newCommunityLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 9.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.blueDark,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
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
});
