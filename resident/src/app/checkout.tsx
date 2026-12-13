import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { fetchAddresses, formatAddress } from '@/lib/addresses';
import { useAuth } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { placeOrder } from '@/lib/orders';
import type { ApiAddress } from '@/lib/types';

function money(value: number) {
  return `₹${value.toLocaleString('en-IN')}`;
}

export default function CheckoutScreen() {
  const { token, user } = useAuth();
  const { items, totalItems, subtotal, mrpTotal, savings, loading, refresh } = useCart();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 980;

  const [addresses, setAddresses] = useState<ApiAddress[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setAddressLoading(true);
    fetchAddresses(token)
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        const preferred = list.find((row) => row.isDefault) ?? list[0];
        setSelectedId(preferred ? preferred.id : null);
      })
      .catch(() => {
        /* Keep manual fallback until the resident adds an address. */
      })
      .finally(() => {
        if (active) setAddressLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function submit() {
    if (!token) return;
    setPlacing(true);
    setError(null);
    try {
      const selected = addresses.find((row) => row.id === selectedId);
      const order = await placeOrder(token, {
        deliveryAddress: selected ? formatAddress(selected) : undefined,
        notes: notes.trim() ? notes.trim() : undefined,
      });
      await refresh();
      router.replace({ pathname: '/payment', params: { orderId: order.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place your order.');
    } finally {
      setPlacing(false);
    }
  }

  if (!token) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Checkout"
          title="Almost there"
          subtitle="Sign in to place your community order and choose a delivery address."
        />
        <SignInRequired
          title="Sign in to check out"
          message="Your cart is saved — signing in keeps it and links the order to your community."
        />
      </ScreenShell>
    );
  }

  if (!loading && items.length === 0) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Checkout"
          title="Your cart is empty"
          subtitle="Add a few community essentials before checking out."
        />
        <Button label="Browse products" onPress={() => router.push('/')} />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Checkout"
        title="Confirm your community order"
        subtitle="Choose where it goes, add a note for the delivery crew, then pay."
        onBack={() => router.push('/cart')}
        backLabel="Back to cart"
      />

      <View style={[styles.main, wide && styles.mainWide]}>
        <View style={styles.left}>
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Delivery address</Text>
              <Button
                label="Manage"
                variant="ghost"
                size="sm"
                onPress={() => router.push('/addresses')}
              />
            </View>

            {addressLoading ? (
              <Text style={styles.muted}>Loading your addresses…</Text>
            ) : addresses.length === 0 ? (
              <View style={styles.emptyAddress}>
                <Ionicons name="location-outline" size={22} color={Colors.blue} />
                <Text style={styles.emptyAddressTitle}>No saved address yet</Text>
                <Text style={styles.emptyAddressText}>
                  Your community details will be used for this order. Add an address to be precise.
                </Text>
                <Button
                  label="Add an address"
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push('/addresses')}
                />
              </View>
            ) : (
              <View style={styles.addressList}>
                {addresses.map((address) => {
                  const active = address.id === selectedId;
                  return (
                    <Pressable
                      key={address.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedId(address.id)}
                      style={[styles.addressCard, active && styles.addressCardActive]}
                    >
                      <View style={[styles.radio, active && styles.radioActive]}>
                        {active ? <View style={styles.radioDot} /> : null}
                      </View>
                      <View style={styles.addressCopy}>
                        <View style={styles.addressLabelRow}>
                          <Text style={styles.addressLabel}>{address.label}</Text>
                          {address.isDefault ? (
                            <View style={styles.defaultChip}>
                              <Text style={styles.defaultChipText}>Default</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.addressText}>{formatAddress(address)}</Text>
                        {address.phone ? <Text style={styles.addressPhone}>{address.phone}</Text> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery notes</Text>
            <TextField
              label="Notes for the crew (optional)"
              placeholder="Gate code, preferred time, leave at the door…"
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={300}
            />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivering to</Text>
            <View style={styles.communityRow}>
              <Ionicons name="people-outline" size={18} color={Colors.blueDark} />
              <Text style={styles.communityText}>
                {user?.community
                  ? `${user.community.name} · PIN ${user.community.pinCode}`
                  : 'Your community'}
              </Text>
            </View>
            <Text style={styles.muted}>
              One consolidated delivery reaches your community gate. Neighbours&apos; orders travel
              in the same run.
            </Text>
          </View>
        </View>

        <View style={[styles.summary, wide && styles.summaryWide]}>
          <Text style={styles.cardTitle}>Order summary</Text>
          <View style={styles.lines}>
            {items.map((item) => (
              <View key={item.product.id} style={styles.line}>
                <Text style={styles.lineName} numberOfLines={2}>
                  {item.quantity} × {item.product.name}
                </Text>
                <Text style={styles.lineValue}>
                  {money(item.product.price * item.quantity)}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Items ({totalItems})</Text>
            <Text style={styles.rowValue}>{money(subtotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>MRP value</Text>
            <Text style={[styles.rowValue, styles.strike]}>{money(mrpTotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Savings</Text>
            <Text style={[styles.rowValue, styles.savings]}>− {money(savings)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Delivery</Text>
            <Text style={[styles.rowValue, styles.savings]}>Free</Text>
          </View>

          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total payable</Text>
            <Text style={styles.totalValue}>{money(subtotal)}</Text>
          </View>

          {error ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Button
            label="Place order & pay"
            fullWidth
            loading={placing}
            onPress={() => void submit()}
          />
          <Text style={styles.finePrint}>
            Simulated payment only. No card details are collected or stored.
          </Text>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  main: {
    gap: 20,
  },
  mainWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  left: {
    flex: 1,
    gap: 16,
  },
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 18,
    gap: 12,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    letterSpacing: -0.3,
    color: Colors.ink,
  },
  muted: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.muted,
  },
  emptyAddress: {
    alignItems: 'flex-start',
    gap: 8,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  emptyAddressTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.ink,
  },
  emptyAddressText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.muted,
  },
  addressList: {
    gap: 10,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
  },
  addressCardActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueSoft,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioActive: {
    borderColor: Colors.blue,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.blue,
  },
  addressCopy: {
    flex: 1,
    gap: 3,
  },
  addressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addressLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.ink,
  },
  defaultChip: {
    paddingHorizontal: 7,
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
    fontSize: 12,
    lineHeight: 17,
    color: Colors.text,
  },
  addressPhone: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  communityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  communityText: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.blueDark,
  },
  summary: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 18,
    gap: 9,
  },
  summaryWide: {
    width: 360,
    flexShrink: 0,
  },
  lines: {
    gap: 8,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  lineName: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.text,
  },
  lineValue: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.navy,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.line,
    marginVertical: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
  },
  rowValue: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.text,
  },
  strike: {
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  savings: {
    color: Colors.greenDark,
    fontFamily: Fonts.semibold,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 14.5,
    color: Colors.ink,
  },
  totalValue: {
    fontFamily: Fonts.extrabold,
    fontSize: 23,
    letterSpacing: -0.7,
    color: Colors.navy,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    padding: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
  finePrint: {
    fontFamily: Fonts.regular,
    fontSize: 10.5,
    color: Colors.muted,
    textAlign: 'center',
  },
});
