import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchOrders } from '@/lib/orders';
import type { ApiOrder } from '@/lib/types';

function money(value: number | string) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function OrdersScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    fetchOrders(token)
      .then((rows) => {
        if (active) {
          setOrders(rows);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load your orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (!token) {
    return (
      <ScreenShell>
        <PageTitle eyebrow="My orders" title="Order history" />
        <SignInRequired
          title="Sign in to see your orders"
          message="Your order codes, delivery status and payment history live in your account."
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="My orders"
        title="Order history"
        subtitle="Track community deliveries, pay for an unpaid order, or reorder in a tap."
      />

      {loading ? (
        <Text style={styles.state}>Loading your orders…</Text>
      ) : error ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={24} color={Colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="receipt-outline" size={30} color={Colors.blue} />
          </View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptyText}>
            When you check out, your order and its pooled delivery will appear here.
          </Text>
          <Button label="Start shopping" onPress={() => router.push('/')} />
        </View>
      ) : (
        <View style={styles.list}>
          {orders.map((order) => {
            const unpaid = order.paymentStatus === 'UNPAID' && order.status !== 'CANCELLED';
            return (
              <View key={order.id} style={styles.card}>
                <Pressable
                  onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
                  style={({ pressed }) => [styles.cardBody, pressed && styles.cardPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`Order ${order.code}`}
                >
                  <View style={styles.cardHead}>
                    <View style={styles.codeBlock}>
                      <Text style={styles.code}>{order.code}</Text>
                      <Text style={styles.date}>{formatDate(order.placedAt)}</Text>
                    </View>
                    <View style={styles.badges}>
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus} />
                    </View>
                  </View>

                  <View style={styles.itemRow}>
                    <View style={styles.itemIcon}>
                      <Ionicons name="cube-outline" size={18} color={Colors.blueDark} />
                    </View>
                    <View style={styles.itemCopy}>
                      <Text style={styles.itemSummary} numberOfLines={1}>
                        {order.items
                          .slice(0, 3)
                          .map((item) => `${item.quantity} × ${item.name}`)
                          .join(', ')}
                        {order.items.length > 3 ? ` +${order.items.length - 3} more` : ''}
                      </Text>
                      <Text style={styles.itemMeta}>
                        {order.items.length} {order.items.length === 1 ? 'line' : 'lines'} ·
                        {' '}
                        {order.delivery ? `Delivery ${order.delivery.status.toLowerCase().replaceAll('_', ' ')}` : 'Delivery pending'}
                      </Text>
                    </View>
                    <Text style={styles.total}>{money(order.totalAmount)}</Text>
                  </View>
                </Pressable>

                <View style={styles.cardFoot}>
                  <View style={styles.footLeft}>
                    <Ionicons name="location-outline" size={13} color={Colors.muted} />
                    <Text style={styles.address} numberOfLines={1}>
                      {order.deliveryAddress}
                    </Text>
                  </View>
                  {unpaid ? (
                    <Button
                      label="Pay now"
                      variant="success"
                      size="sm"
                      onPress={() => router.push({ pathname: '/payment', params: { orderId: order.id } })}
                    />
                  ) : (
                    <Button
                      label="View order"
                      variant="secondary"
                      size="sm"
                      onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
                    />
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 26,
  },
  errorCard: {
    alignItems: 'center',
    gap: 10,
    padding: 22,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    backgroundColor: Colors.dangerSoft,
  },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.danger,
    textAlign: 'center',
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
    maxWidth: 480,
    marginBottom: 6,
  },
  list: {
    gap: 14,
  },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  cardBody: {
    gap: 12,
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  codeBlock: {
    gap: 2,
  },
  code: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    letterSpacing: 0.4,
    color: Colors.navy,
  },
  date: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  itemCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  itemSummary: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.text,
  },
  itemMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
    textTransform: 'capitalize',
  },
  total: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.navy,
  },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  footLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    minWidth: 180,
  },
  address: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
});
