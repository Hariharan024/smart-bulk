import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  formatAddress,
  setDefaultAddress,
  updateAddress,
} from '@/lib/addresses';
import { useAuth } from '@/lib/auth';
import { detectAddress } from '@/lib/geo';
import type { ApiAddress } from '@/lib/types';

type FormState = {
  label: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault: boolean;
};

const EMPTY_FORM: FormState = {
  label: 'Home',
  line1: '',
  line2: '',
  city: 'Chennai',
  state: 'Tamil Nadu',
  pincode: '',
  phone: '',
  isDefault: false,
};

export default function AddressesScreen() {
  const { token, user } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [addresses, setAddresses] = useState<ApiAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    fetchAddresses(token)
      .then((list) => {
        if (active) {
          setAddresses(list);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load your addresses.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      label: addresses.length === 0 ? 'Home' : 'Work',
      phone: user?.phone ?? '',
      city: user?.community?.city || 'Chennai',
      state: user?.community?.state || 'Tamil Nadu',
      pincode: user?.community?.pinCode || '',
      isDefault: addresses.length === 0,
    });
    setError(null);
    setFormOpen(true);
  }

  function openEdit(address: ApiAddress) {
    setEditingId(address.id);
    setForm({
      label: address.label,
      line1: address.line1,
      line2: address.line2 ?? '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      phone: address.phone ?? '',
      isDefault: address.isDefault,
    });
    setError(null);
    setFormOpen(true);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function useLocation() {
    setDetecting(true);
    setError(null);
    try {
      const place = await detectAddress();
      setForm((current) => ({
        ...current,
        line1: place.line1 || current.line1,
        line2: place.line2 || current.line2,
        city: place.city || current.city,
        state: place.state || current.state,
        pincode: place.pincode || current.pincode,
      }));
      setNotice('Location found. Check the address before saving.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not detect your location.');
    } finally {
      setDetecting(false);
    }
  }

  async function save() {
    if (!token) return;
    if (form.line1.trim().length < 3) {
      setError('Enter the building, street or area.');
      return;
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      setError('Enter a 6-digit PIN code.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        label: form.label.trim() || 'Home',
        line1: form.line1.trim(),
        line2: form.line2.trim() || undefined,
        city: form.city.trim() || 'Chennai',
        state: form.state.trim() || 'Tamil Nadu',
        pincode: form.pincode.trim(),
        phone: form.phone.trim() || undefined,
        isDefault: form.isDefault,
      };

      const list =
        editingId && editingId !== null
          ? await updateAddress(token, editingId, payload)
          : await createAddress(token, payload);

      setAddresses(list);
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setNotice(editingId ? 'Address updated.' : 'Address added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this address.');
    } finally {
      setSaving(false);
    }
  }

  async function makeDefault(address: ApiAddress) {
    if (!token) return;
    try {
      setAddresses(await setDefaultAddress(token, address.id));
      setNotice(`${address.label} is now your default address.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the default address.');
    }
  }

  async function remove(address: ApiAddress) {
    if (!token) return;
    try {
      setAddresses(await deleteAddress(token, address.id));
      setConfirmDeleteId(null);
      setNotice(`${address.label} removed.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove this address.');
    }
  }

  if (!token) {
    return (
      <ScreenShell>
        <PageTitle eyebrow="Account" title="Saved addresses" />
        <SignInRequired
          title="Sign in to manage addresses"
          message="Save your home, office and community addresses for faster checkout."
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Account"
        title="Saved addresses"
        subtitle="Choose where your community orders should arrive. One address is the default at checkout."
        right={<Button label="Add address" size="sm" onPress={openNew} />}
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

      {error && !formOpen ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {formOpen ? (
        <View style={styles.formCard}>
          <View style={styles.formHead}>
            <Text style={styles.formTitle}>{editingId ? 'Edit address' : 'New address'}</Text>
            <Button
              label="Use my location"
              variant="secondary"
              size="sm"
              loading={detecting}
              onPress={() => void useLocation()}
            />
          </View>

          <View style={[styles.formGrid, wide && styles.formGridWide]}>
            <View style={styles.formCell}>
              <TextField
                label="Label"
                placeholder="Home, Work, Parents…"
                value={form.label}
                onChangeText={(value) => update('label', value)}
                maxLength={40}
              />
            </View>
            <View style={styles.formCell}>
              <TextField
                label="Phone for this address"
                placeholder="10-digit mobile"
                value={form.phone}
                onChangeText={(value) => update('phone', value)}
                keyboardType="phone-pad"
                maxLength={20}
              />
            </View>
            <View style={styles.formCellFull}>
              <TextField
                label="Address line 1"
                placeholder="Flat / house, building, street"
                value={form.line1}
                onChangeText={(value) => update('line1', value)}
                maxLength={160}
              />
            </View>
            <View style={styles.formCellFull}>
              <TextField
                label="Address line 2 (optional)"
                placeholder="Area, landmark"
                value={form.line2}
                onChangeText={(value) => update('line2', value)}
                maxLength={160}
              />
            </View>
            <View style={styles.formCell}>
              <TextField
                label="City"
                value={form.city}
                onChangeText={(value) => update('city', value)}
                maxLength={60}
              />
            </View>
            <View style={styles.formCell}>
              <TextField
                label="State"
                value={form.state}
                onChangeText={(value) => update('state', value)}
                maxLength={60}
              />
            </View>
            <View style={styles.formCell}>
              <TextField
                label="PIN code"
                placeholder="600001"
                value={form.pincode}
                onChangeText={(value) => update('pincode', value.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
              />
            </View>
          </View>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: form.isDefault }}
            onPress={() => update('isDefault', !form.isDefault)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, form.isDefault && styles.checkboxActive]}>
              {form.isDefault ? (
                <Ionicons name="checkmark" size={12} color={Colors.white} />
              ) : null}
            </View>
            <Text style={styles.checkLabel}>Make this my default delivery address</Text>
          </Pressable>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.formActions}>
            <Button
              label={editingId ? 'Save changes' : 'Save address'}
              loading={saving}
              onPress={() => void save()}
            />
            <Button
              label="Cancel"
              variant="ghost"
              onPress={() => {
                setFormOpen(false);
                setEditingId(null);
                setError(null);
              }}
            />
          </View>
        </View>
      ) : null}

      {loading ? (
        <Text style={styles.state}>Loading addresses…</Text>
      ) : addresses.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="location-outline" size={30} color={Colors.blue} />
          </View>
          <Text style={styles.emptyTitle}>No saved addresses</Text>
          <Text style={styles.emptyText}>
            Add your home address, or use your location to fill it in automatically.
          </Text>
          <View style={styles.emptyActions}>
            <Button label="Add address" onPress={openNew} />
            <Button
              label="Use my location"
              variant="secondary"
              loading={detecting}
              onPress={() => void useLocation()}
            />
          </View>
        </View>
      ) : (
        <View style={styles.list}>
          {addresses.map((address) => (
            <View key={address.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.icon, { backgroundColor: address.isDefault ? Colors.blueSoft : Colors.surfaceAlt }]}>
                  <Ionicons
                    name={address.label.toLowerCase() === 'office' || address.label.toLowerCase() === 'work' ? 'briefcase-outline' : 'home-outline'}
                    size={19}
                    color={Colors.blueDark}
                  />
                </View>
                <View style={styles.cardCopy}>
                  <View style={styles.labelRow}>
                    <Text style={styles.label}>{address.label}</Text>
                    {address.isDefault ? (
                      <View style={styles.defaultChip}>
                        <Text style={styles.defaultChipText}>Default</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.addressText}>{formatAddress(address)}</Text>
                  {address.phone ? <Text style={styles.phone}>{address.phone}</Text> : null}
                </View>
              </View>

              <View style={styles.cardActions}>
                {address.isDefault ? null : (
                  <Button
                    label="Set default"
                    variant="secondary"
                    size="sm"
                    onPress={() => void makeDefault(address)}
                  />
                )}
                <Button label="Edit" variant="ghost" size="sm" onPress={() => openEdit(address)} />
                {confirmDeleteId === address.id ? (
                  <>
                    <Button
                      label="Confirm delete"
                      variant="danger"
                      size="sm"
                      onPress={() => void remove(address)}
                    />
                    <Button
                      label="Keep"
                      variant="ghost"
                      size="sm"
                      onPress={() => setConfirmDeleteId(null)}
                    />
                  </>
                ) : (
                  <Button
                    label="Delete"
                    variant="danger"
                    size="sm"
                    onPress={() => setConfirmDeleteId(address.id)}
                  />
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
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
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 24,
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
  formCard: {
    gap: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    marginBottom: 18,
  },
  formHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  formTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.ink,
  },
  formGrid: {
    gap: 12,
  },
  formGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  formCell: {
    flex: 1,
    minWidth: 220,
    gap: 12,
  },
  formCellFull: {
    width: '100%',
    gap: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blue,
  },
  checkLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.text,
  },
  formActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  empty: {
    alignItems: 'center',
    gap: 9,
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.xl,
    backgroundColor: Colors.white,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  emptyTitle: {
    fontFamily: Fonts.bold,
    fontSize: 21,
    letterSpacing: -0.5,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 460,
  },
  emptyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  list: {
    gap: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
    gap: 3,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.ink,
  },
  defaultChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenSoft,
  },
  defaultChipText: {
    fontFamily: Fonts.semibold,
    fontSize: 9.5,
    color: Colors.greenDark,
  },
  addressText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.text,
  },
  phone: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    paddingTop: 11,
  },
});
