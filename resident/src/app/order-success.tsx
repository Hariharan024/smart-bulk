import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchOrder } from '@/lib/orders';
import type { ApiOrder } from '@/lib/types';

function money(value: number | string) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

export default function OrderSuccessScreen() {
  const raw = useLocalSearchParams<{ orderId: string }>().orderId;
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const { token } = useAuth();
  const router = useRouter();

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !orderId) return;
    let active = true;
    fetchOrder(token, orderId)
      .then((row) => {
        if (active) setOrder(row);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this order.');
      });
    return () => {
      active = false;
    };
  }, [token, orderId]);

  if (!token) {
    return (
      <ScreenShell>
        <SignInRequired title="Sign in to see your order" />
      </ScreenShell>
    );
  }

  if (!order) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Order placed"
          title="Loading your order…"
          subtitle={error ?? 'Fetching the confirmation from your community order book.'}
        />
      </ScreenShell>
    );
  }

  const paid = order.paymentStatus === 'PAID';
  const cod = order.paymentMethod === 'CASH_ON_DELIVERY';

  return (
    <ScreenShell>
      <View style={styles.hero}>
        <View style={[styles.icon, paid ? styles.iconPaid : styles.iconCod]}>
          <Ionicons
            name={paid ? 'checkmark-circle' : 'time-outline'}
            size={40}
            color={paid ? Colors.greenDark : Colors.blueDark}
          />
        </View>
        <Text style={styles.eyebrow}>{paid ? 'Payment successful' : 'Order confirmed'}</Text>
        <Text style={styles.title}>
          {paid ? 'Your community order is confirmed.' : 'Pay in cash when your order arrives.'}
        </Text>
        <Text style={styles.subtitle}>
          {paid
            ? 'Neighbours in your community will receive their pooled delivery in the same run.'
            : 'The delivery partner will collect the amount at your gate. Keep the order code handy.'}
        </Text>

        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>Order code</Text>
          <Text style={styles.code}>{order.code}</Text>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Total</Text>
            <Text style={styles.infoValue}>{money(order.totalAmount)}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Items</Text>
            <Text style={styles.infoValue}>{order.items.length}</Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Payment</Text>
            <Text style={styles.infoValue}>{cod ? 'Cash on delivery' : 'Paid'}</Text>
          </View>
        </View>

        <View style={styles.addressCard}>
          <Ionicons name="location-outline" size={18} color={Colors.blueDark} />
          <View style={styles.addressCopy}>
            <Text style={styles.addressLabel}>Delivering to</Text>
            <Text style={styles.addressText}>{order.deliveryAddress}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            label="Track this order"
            onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
          />
          <Button
            label="Browse the marketplace"
            variant="secondary"
            onPress={() => router.push('/')}
          />
          <Button label="All my orders" variant="ghost" onPress={() => router.push('/orders')} />
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 10,
    maxWidth: 640,
    alignSelf: 'center',
    paddingVertical: 10,
  },
  icon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconPaid: {
    backgroundColor: Colors.greenSoft,
  },
  iconCod: {
    backgroundColor: Colors.blueSoft,
  },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: Colors.blue,
  },
  title: {
    fontFamily: Fonts.extrabold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.9,
    color: Colors.ink,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 480,
  },
  codeCard: {
    alignItems: 'center',
    gap: 2,
    marginTop: 10,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  codeLabel: {
    fontFamily: Fonts.medium,
    fontSize: 10.5,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  code: {
    fontFamily: Fonts.extrabold,
    fontSize: 20,
    letterSpacing: 1,
    color: Colors.navy,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignSelf: 'stretch',
    marginTop: 6,
  },
  infoCell: {
    flex: 1,
    minWidth: 130,
    alignItems: 'center',
    gap: 3,
    padding: 13,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  infoLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  infoValue: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.navy,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    alignSelf: 'stretch',
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.blueSoft,
  },
  addressCopy: {
    flex: 1,
    gap: 2,
  },
  addressLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: Colors.blueDark,
  },
  addressText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.text,
  },
  actions: {
    gap: 10,
    alignSelf: 'stretch',
    marginTop: 8,
  },
});
