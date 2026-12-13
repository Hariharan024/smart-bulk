import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchOrder, payOrder, type PayMethod } from '@/lib/orders';
import type { ApiOrder } from '@/lib/types';

function money(value: number | string) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

const METHODS: {
  key: PayMethod;
  title: string;
  detail: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: 'SIMULATED_UPI',
    title: 'UPI',
    detail: 'Google Pay, PhonePe or any UPI app · simulated',
    icon: 'phone-portrait-outline',
  },
  {
    key: 'SIMULATED_CARD',
    title: 'Card',
    detail: 'Credit or debit card · simulated, nothing is charged',
    icon: 'card-outline',
  },
  {
    key: 'CASH_ON_DELIVERY',
    title: 'Cash on delivery',
    detail: 'Pay the delivery partner when your order arrives',
    icon: 'cash-outline',
  },
];

export default function PaymentScreen() {
  const raw = useLocalSearchParams<{ orderId: string }>().orderId;
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const { token } = useAuth();
  const router = useRouter();

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [method, setMethod] = useState<PayMethod>('SIMULATED_UPI');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !orderId) return;
    let active = true;
    setLoading(true);
    fetchOrder(token, orderId)
      .then((row) => {
        if (!active) return;
        if (row.paymentStatus === 'PAID') {
          router.replace({ pathname: '/order-success', params: { orderId: row.id } });
          return;
        }
        setOrder(row);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this order.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, orderId, router]);

  async function pay() {
    if (!token || !order) return;
    setPaying(true);
    setError(null);
    try {
      await payOrder(token, order.id, method);
      router.replace({ pathname: '/order-success', params: { orderId: order.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment could not be completed.');
    } finally {
      setPaying(false);
    }
  }

  if (!token) {
    return (
      <ScreenShell>
        <PageTitle eyebrow="Payment" title="Sign in to pay" />
        <SignInRequired title="Sign in to complete payment" />
      </ScreenShell>
    );
  }

  if (loading) {
    return (
      <ScreenShell>
        <Text style={styles.state}>Loading your order…</Text>
      </ScreenShell>
    );
  }

  if (!order) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Payment"
          title="Order not found"
          subtitle={error ?? 'This order could not be loaded.'}
          onBack={() => router.push('/orders')}
          backLabel="My orders"
        />
      </ScreenShell>
    );
  }

  const isCod = method === 'CASH_ON_DELIVERY';

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Payment"
        title="Choose how to pay"
        subtitle={`Order ${order.code} · ${money(order.totalAmount)} · simulated checkout`}
        onBack={() => router.push('/orders')}
        backLabel="Pay later"
      />

      <View style={styles.layout}>
        <View style={styles.methods}>
          {METHODS.map((item) => {
            const active = method === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setMethod(item.key)}
                style={[styles.method, active && styles.methodActive]}
              >
                <View style={[styles.methodIcon, active && styles.methodIconActive]}>
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={active ? Colors.blue : Colors.muted}
                  />
                </View>
                <View style={styles.methodCopy}>
                  <Text style={[styles.methodTitle, active && styles.methodTitleActive]}>
                    {item.title}
                  </Text>
                  <Text style={styles.methodDetail}>{item.detail}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}

          <View style={styles.secure}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.greenDark} />
            <Text style={styles.secureText}>
              This is a simulated payment for the prototype. No real money moves and no card
              details are stored.
            </Text>
          </View>

          {error ? (
            <View style={styles.error}>
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Payable now</Text>
          <Text style={styles.amount}>{isCod ? money(0) : money(order.totalAmount)}</Text>
          {isCod ? (
            <Text style={styles.summaryNote}>
              {money(order.totalAmount)} due in cash when the order is delivered.
            </Text>
          ) : (
            <Text style={styles.summaryNote}>
              A simulated confirmation is created instantly for {money(order.totalAmount)}.
            </Text>
          )}

          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Items</Text>
            <Text style={styles.rowValue}>{order.items.length}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Order total</Text>
            <Text style={styles.rowValue}>{money(order.totalAmount)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Delivery</Text>
            <Text style={[styles.rowValue, styles.free]}>Free</Text>
          </View>

          <Button
            label={isCod ? 'Confirm cash on delivery' : `Pay ${money(order.totalAmount)}`}
            fullWidth
            loading={paying}
            onPress={() => void pay()}
          />
          <Button
            label="Pay later from My orders"
            variant="ghost"
            fullWidth
            onPress={() => router.push('/orders')}
          />
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 30,
  },
  layout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 20,
  },
  methods: {
    flex: 2,
    minWidth: 300,
    gap: 12,
  },
  method: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  methodActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueSoft,
  },
  methodIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceAlt,
  },
  methodIconActive: {
    backgroundColor: Colors.white,
  },
  methodCopy: {
    flex: 1,
    gap: 2,
  },
  methodTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.ink,
  },
  methodTitleActive: {
    color: Colors.blueDark,
  },
  methodDetail: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.muted,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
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
  secure: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.greenSoft,
  },
  secureText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.greenDark,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    padding: 11,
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
  summary: {
    flex: 1,
    minWidth: 290,
    maxWidth: 380,
    gap: 8,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  summaryTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  amount: {
    fontFamily: Fonts.extrabold,
    fontSize: 30,
    letterSpacing: -1,
    color: Colors.navy,
  },
  summaryNote: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    lineHeight: 17,
    color: Colors.muted,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.line,
    marginVertical: 6,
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
  free: {
    color: Colors.greenDark,
    fontFamily: Fonts.semibold,
  },
});
