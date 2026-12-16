import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { lookupCommunity, type Community } from '@/lib/communities';
import { changeCommunity, updateProfile } from '@/lib/profile';
import {
  hasProfileErrors,
  isSamePin,
  pinProblem,
  toProfilePayload,
  validatePersonalDetails,
  type PersonalDetailsErrors,
} from '@/lib/profile-validation';

type DetailsForm = {
  name: string;
  phone: string;
  address: string;
};

export default function ProfileScreen() {
  const { user, token, applyUser } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 980;

  const [form, setForm] = useState<DetailsForm>({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
  });
  const [fieldErrors, setFieldErrors] = useState<PersonalDetailsErrors>({});
  const [saving, setSaving] = useState(false);

  const [pin, setPin] = useState('');
  const [communityError, setCommunityError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Community | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [changing, setChanging] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!token || !user) {
    return (
      <ScreenShell>
        <PageTitle eyebrow="Account" title="My profile" />
        <SignInRequired
          title="Sign in to manage your profile"
          message="Your profile keeps your contact details and community PIN in one place."
        />
      </ScreenShell>
    );
  }

  const currentUser = user;
  const authToken = token;

  const initials =
    currentUser.name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?';

  const trimmed = toProfilePayload(form);
  const dirty =
    trimmed.name !== currentUser.name ||
    (trimmed.phone ?? '') !== (currentUser.phone ?? '') ||
    (trimmed.address ?? '') !== (currentUser.address ?? '');

  const samePin = isSamePin(currentUser.pinCode, pin);
  const communityPlace = currentUser.community
    ? [currentUser.community.area, currentUser.community.city].filter(Boolean).join(', ')
    : '';

  function updateForm<K extends keyof DetailsForm>(key: K, value: DetailsForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  }

  function resetDetails() {
    setForm({
      name: currentUser.name,
      phone: currentUser.phone ?? '',
      address: currentUser.address ?? '',
    });
    setFieldErrors({});
    setError(null);
  }

  async function saveDetails() {
    if (saving) return;
    const nextErrors = validatePersonalDetails(form);
    setFieldErrors(nextErrors);
    setNotice(null);
    setError(null);
    if (hasProfileErrors(nextErrors)) return;

    setSaving(true);
    try {
      const updated = await updateProfile(authToken, trimmed);
      applyUser(updated);
      setForm({
        name: trimmed.name,
        phone: trimmed.phone ?? '',
        address: trimmed.address ?? '',
      });
      setNotice('Your personal details were saved.');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not save your details.');
    } finally {
      setSaving(false);
    }
  }

  function resetCommunityReview() {
    setPreview(null);
    setConfirming(false);
    setCommunityError(null);
  }

  async function reviewCommunity() {
    if (checkingPin || changing) return;
    setNotice(null);
    setError(null);
    setPreview(null);
    setConfirming(false);

    const problem = pinProblem(pin);
    if (problem) {
      setCommunityError(problem);
      return;
    }
    if (samePin) {
      setCommunityError(`You are already in PIN ${pin.trim()}.`);
      return;
    }

    setCommunityError(null);
    setCheckingPin(true);
    try {
      const found = await lookupCommunity(pin);
      if (!found) {
        setCommunityError(`No community is registered with PIN ${pin.trim()} yet.`);
        return;
      }
      setPreview(found);
      setConfirming(true);
    } catch (problem) {
      setCommunityError(
        problem instanceof Error ? problem.message : 'Could not look up that PIN code.'
      );
    } finally {
      setCheckingPin(false);
    }
  }

  async function confirmCommunity() {
    if (!preview || changing) return;
    setChanging(true);
    setNotice(null);
    setCommunityError(null);
    try {
      const updated = await changeCommunity(authToken, preview.pinCode);
      applyUser(updated);
      setPin('');
      setPreview(null);
      setConfirming(false);
      setNotice(
        `Your community is now ${updated.community?.name ?? `PIN ${updated.pinCode ?? ''}`}.`
      );
    } catch (problem) {
      setCommunityError(
        problem instanceof Error ? problem.message : 'Could not change your community.'
      );
      setConfirming(false);
    } finally {
      setChanging(false);
    }
  }

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Account"
        title="My profile"
        subtitle="Review your account details, update how your community reaches you, and manage your PIN-code community."
      />

      {notice ? (
        <View style={styles.notice} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={16} color={Colors.greenDark} />
          <Text style={styles.noticeText}>{notice}</Text>
          <Pressable onPress={() => setNotice(null)} hitSlop={8} accessibilityLabel="Dismiss">
            <Ionicons name="close" size={15} color={Colors.greenDark} />
          </Pressable>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={() => setError(null)} hitSlop={8} accessibilityLabel="Dismiss">
            <Ionicons name="close" size={15} color={Colors.danger} />
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.grid, wide && styles.gridWide]}>
        <View style={styles.column}>
          <View style={styles.card}>
            <View style={styles.identityRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.identityCopy}>
                <Text style={styles.name}>{currentUser.name}</Text>
                <Text style={styles.username}>@{currentUser.username || currentUser.email}</Text>
              </View>
              <View style={styles.roleChip}>
                <Ionicons name="home-outline" size={12} color={Colors.blueDark} />
                <Text style={styles.roleChipText}>Resident</Text>
              </View>
            </View>

            <View style={styles.infoGrid}>
              <InfoRow label="Email" value={currentUser.email} />
              <InfoRow label="Phone" value={currentUser.phone || 'Not added'} />
              <InfoRow label="Current PIN" value={currentUser.pinCode || 'Not set'} />
              <InfoRow
                label="Community"
                value={currentUser.community?.name || 'Not assigned'}
              />
              <InfoRow label="Area" value={communityPlace || 'Not available'} />
              <InfoRow label="Profile address" value={currentUser.address || 'Not added'} full />
            </View>

            <Text style={styles.readOnlyHint}>
              Email and username are read-only. Your phone and profile address can be edited.
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <View style={styles.cardHeadingIcon}>
                <Ionicons name="location-outline" size={18} color={Colors.blue} />
              </View>
              <View style={styles.cardHeadingCopy}>
                <Text style={styles.cardTitle}>Community & PIN</Text>
                <Text style={styles.cardSubtitle}>
                  Bulk pools and community campaigns are grouped by PIN code.
                </Text>
              </View>
            </View>

            <View style={styles.currentCommunity}>
              <View style={styles.currentCommunityIcon}>
                <Ionicons name="business-outline" size={19} color={Colors.greenDark} />
              </View>
              <View style={styles.currentCommunityCopy}>
                <Text style={styles.currentCommunityName}>
                  {currentUser.community?.name || 'No community assigned'}
                </Text>
                <Text style={styles.currentCommunityMeta}>
                  {communityPlace ? `${communityPlace} · ` : ''}PIN {currentUser.pinCode || '—'}
                </Text>
              </View>
            </View>

            <TextField
              label="New PIN code"
              placeholder="6-digit community PIN"
              value={pin}
              onChangeText={(value) => {
                setPin(value.replace(/\D/g, '').slice(0, 6));
                setCommunityError(null);
                setPreview(null);
                setConfirming(false);
              }}
              keyboardType="number-pad"
              maxLength={6}
              hint="Enter the PIN code of an existing community."
              error={communityError ?? undefined}
              editable={!checkingPin && !changing}
            />

            {!confirming ? (
              <View style={styles.formActions}>
                <Button
                  label={checkingPin ? 'Checking PIN…' : 'Review change'}
                  variant="secondary"
                  loading={checkingPin}
                  onPress={() => void reviewCommunity()}
                  disabled={changing}
                />
              </View>
            ) : null}

            {confirming && preview ? (
              <View style={styles.confirmBox}>
                <View style={styles.confirmHead}>
                  <Ionicons name="alert-circle" size={18} color={Colors.amber} />
                  <Text style={styles.confirmTitle}>Confirm community change</Text>
                </View>
                <Text style={styles.confirmText}>
                  Move from <Text style={styles.strong}>{currentUser.community?.name || 'your current community'}</Text>{' '}
                  (PIN {currentUser.pinCode || '—'}) to <Text style={styles.strong}>{preview.name}</Text> (PIN{' '}
                  {preview.pinCode})?
                </Text>

                <Consequence>
                  Your cart, orders, saved addresses and profile details stay in your account.
                </Consequence>
                <Consequence>
                  Pools from your current community will no longer be listed, and pools from the
                  new community will appear instead.
                </Consequence>
                <Consequence>
                  Existing pool participation is not deleted; it simply stays with the previous
                  community.
                </Consequence>

                <View style={styles.formActions}>
                  <Button
                    label="Confirm change"
                    loading={changing}
                    onPress={() => void confirmCommunity()}
                  />
                  <Button
                    label="Keep current community"
                    variant="ghost"
                    onPress={resetCommunityReview}
                    disabled={changing}
                  />
                </View>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.column}>
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <View style={styles.cardHeadingIcon}>
                <Ionicons name="person-outline" size={18} color={Colors.blue} />
              </View>
              <View style={styles.cardHeadingCopy}>
                <Text style={styles.cardTitle}>Personal details</Text>
                <Text style={styles.cardSubtitle}>
                  These details identify you to your community and on your orders.
                </Text>
              </View>
            </View>

            <View style={styles.fields}>
              <TextField
                label="Full name"
                value={form.name}
                onChangeText={(value) => updateForm('name', value)}
                placeholder="Your full name"
                autoComplete="name"
                maxLength={80}
                error={fieldErrors.name}
                editable={!saving}
              />
              <TextField
                label="Phone"
                value={form.phone}
                onChangeText={(value) => updateForm('phone', value)}
                placeholder="10-digit mobile number"
                keyboardType="phone-pad"
                autoComplete="tel"
                maxLength={20}
                error={fieldErrors.phone}
                hint="Digits, +, spaces or hyphens; 7–15 characters. Leave blank to remove."
                editable={!saving}
              />
              <TextField
                label="Profile address"
                value={form.address}
                onChangeText={(value) => updateForm('address', value)}
                placeholder="Flat, building, street, area"
                multiline
                maxLength={240}
                error={fieldErrors.address}
                hint="This is separate from your saved delivery addresses."
                editable={!saving}
              />
            </View>

            <View style={styles.formActions}>
              <Button
                label="Save changes"
                loading={saving}
                disabled={!dirty}
                onPress={() => void saveDetails()}
              />
              <Button
                label="Reset"
                variant="ghost"
                onPress={resetDetails}
                disabled={!dirty || saving}
              />
            </View>
          </View>

          <View style={styles.securityCard}>
            <Ionicons name="shield-checkmark-outline" size={18} color={Colors.blueDark} />
            <Text style={styles.securityText}>
              Your session stays signed in after a profile or community update. We never display
              your password or authentication token.
            </Text>
          </View>
        </View>
      </View>
    </ScreenShell>
  );
}

function InfoRow({
  label,
  value,
  full = false,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <View style={[styles.infoRow, full && styles.infoRowFull]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Consequence({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.consequence}>
      <Ionicons name="checkmark-circle-outline" size={15} color={Colors.blueDark} />
      <Text style={styles.consequenceText}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 18,
  },
  gridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  column: {
    flex: 1,
    minWidth: 0,
    gap: 18,
  },
  card: {
    gap: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    backgroundColor: Colors.white,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    flexWrap: 'wrap',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blue,
  },
  avatarText: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    color: Colors.white,
  },
  identityCopy: {
    flex: 1,
    minWidth: 140,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: Colors.ink,
  },
  username: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueSoft,
  },
  roleChipText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.blueDark,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoRow: {
    flexGrow: 1,
    flexBasis: 190,
    minWidth: 160,
    gap: 3,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  infoRowFull: {
    flexBasis: '100%',
  },
  infoLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  infoValue: {
    fontFamily: Fonts.medium,
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.ink,
  },
  readOnlyHint: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.muted,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  cardHeadingIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  cardHeadingCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
  },
  cardSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.muted,
  },
  currentCommunity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.greenSoft,
    borderRadius: Radius.lg,
    backgroundColor: Colors.greenSoft,
  },
  currentCommunityIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  currentCommunityCopy: {
    flex: 1,
    gap: 2,
  },
  currentCommunityName: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.greenDark,
  },
  currentCommunityMeta: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.greenDark,
  },
  confirmBox: {
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.amberSoft,
    borderRadius: Radius.lg,
    backgroundColor: Colors.amberSoft,
  },
  confirmHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  confirmTitle: {
    fontFamily: Fonts.bold,
    fontSize: 13.5,
    color: Colors.amber,
  },
  confirmText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.text,
  },
  strong: {
    fontFamily: Fonts.semibold,
    color: Colors.ink,
  },
  consequence: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  consequenceText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.text,
  },
  fields: {
    gap: 14,
  },
  formActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  securityCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.lineStrong,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
  },
  securityText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.muted,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.greenSoft,
    marginBottom: 14,
  },
  noticeText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.greenDark,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    padding: 11,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
});
