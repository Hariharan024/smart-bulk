import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { SignInRequired } from '@/components/sign-in-required';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { cancelOrder, fetchOrder } from '@/lib/orders';
import type { ApiOrder } from '@/lib/types';

function money(value: number | string) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function formatDateTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const FLOW = ['PENDING', 'CONFIRMED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;

const FLOW_LABELS: Record<string, string> = {
  PENDING: 'Order placed',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
};

const PAYMENT_LABELS: Record<string, string> = {
  SIMULATED_UPI: 'UPI (simulated)',
  SIMULATED_CARD: 'Card (simulated)',
  CASH_ON_DELIVERY: 'Cash on delivery',
};

export default function OrderDetailScreen() {
  const raw = useLocalSearchParams<{ id: string }>().id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const { token } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    let active = true;
    setLoading(true);
    fetchOrder(token, id)
      .then((row) => {
        if (active) {
          setOrder(row);
          setError(null);
        }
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
  }, [token, id]);

  async function cancel() {
    if (!token || !order) return;
    setCancelling(true);
    setError(null);
    try {
      const updated = await cancelOrder(token, order.id);
      setOrder(updated);
      setConfirming(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel this order.');
    } finally {
      setCancelling(false);
    }
  }

  if (!token) {
    return (
      <ScreenShell>
        <SignInRequired title="Sign in to see this order" />
      </ScreenShell>
    );
  }

  if (loading) {
    return (
      <ScreenShell>
        <Text style={styles.state}>Loading order…</Text>
      </ScreenShell>
    );
  }

  if (!order) {
    return (
      <ScreenShell>
        <PageTitle
          eyebrow="Order"
          title="Order not found"
          subtitle={error ?? 'This order could not be loaded.'}
          onBack={() => router.push('/orders')}
          backLabel="My orders"
        />
      </ScreenShell>
    );
  }

  const cancelled = order.status === 'CANCELLED';
  const currentStep = FLOW.indexOf(order.status as (typeof FLOW)[number]);
  const canCancel = !cancelled && !['DELIVERED', 'OUT_FOR_DELIVERY'].includes(order.status);
  const unpaid = order.paymentStatus === 'UNPAID' && !cancelled;

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Order detail"
        title={order.code}
        subtitle={`Placed ${formatDateTime(order.placedAt)}`}
        onBack={() => router.push('/orders')}
        backLabel="My orders"
        right={
          <View style={styles.titleBadges}>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
          </View>
        }
      />

      <View style={[styles.layout, wide && styles.layoutWide]}>
        <View style={styles.left}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery progress</Text>
            {cancelled ? (
              <View style={styles.cancelledBox}>
                <Ionicons name="close-circle" size={20} color={Colors.danger} />
                <View style={styles.cancelledCopy}>
                  <Text style={styles.cancelledTitle}>Order cancelled</Text>
                  <Text style={styles.cancelledText}>
                    {order.paymentStatus === 'REFUNDED'
                      ? 'Your simulated payment has been marked as refunded.'
                      : 'No payment was taken for this order.'}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.timeline}>
                {FLOW.map((step, index) => {
                  const done = currentStep >= index;
                  const active = currentStep === index;
                  return (
                    <View key={step} style={styles.timelineItem}>
                      <View style={styles.timelineMarkerCol}>
                        <View
                          style={[
                            styles.timelineDot,
                            done && styles.timelineDotDone,
                            active && styles.timelineDotActive,
                          ]}
                        >
                          {done ? (
                            <Ionicons name="checkmark" size={11} color={Colors.white} />
                          ) : null}
                        </View>
                        {index < FLOW.length - 1 ? (
                          <View style={[styles.timelineLine, done && styles.timelineLineDone]} />
                        ) : null}
                      </View>
                      <View style={styles.timelineCopy}>
                        <Text style={[styles.timelineLabel, done && styles.timelineLabelDone]}>
                          {FLOW_LABELS[step]}
                        </Text>
                        {active ? (
                          <Text style={styles.timelineMeta}>
                            {step === 'DELIVERED'
                              ? formatDateTime(order.delivery?.deliveredAt) || 'Delivered'
                              : 'Current status'}
                          </Text>
                        ) : null}
                        {step === 'OUT_FOR_DELIVERY' && order.delivery?.trackingNote && done ? (
                          <Text style={styles.timelineMeta}>{order.delivery.trackingNote}</Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {order.delivery?.scheduledFor ? (
              <View style={styles.scheduleRow}>
                <Ionicons name="calendar-outline" size={15} color={Colors.blueDark} />
                <Text style={styles.scheduleText}>
                  Scheduled for {formatDateTime(order.delivery.scheduledFor)}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Items</Text>
            <View style={styles.items}>
              {order.items.map((item) => (
                <View key={item.id} style={styles.item}>
                  <View style={styles.itemCopy}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemMeta}>
                      {item.unit} · {money(item.unitPrice)} each
                    </Text>
                  </View>
                  <Text style={styles.itemQty}>× {item.quantity}</Text>
                  <Text style={styles.itemTotal}>{money(item.lineTotal)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Order total</Text>
              <Text style={styles.totalValue}>{money(order.totalAmount)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.right}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Delivery address</Text>
            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={17} color={Colors.blueDark} />
              <Text style={styles.addressText}>{order.deliveryAddress}</Text>
            </View>
            {order.community ? (
              <View style={styles.addressRow}>
                <Ionicons name="people-outline" size={17} color={Colors.muted} />
                <Text style={styles.addressMuted}>
                  {order.community.name} · PIN {order.community.pinCode}
                </Text>
              </View>
            ) : null}
            {order.notes ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Your note</Text>
                <Text style={styles.noteText}>{order.notes}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Payment</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Status</Text>
              <StatusBadge status={order.paymentStatus} />
            </View>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Method</Text>
              <Text style={styles.rowValue}>
                {order.paymentMethod
                  ? PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod
                  : 'Not paid yet'}
              </Text>
            </View>
            {order.payment?.reference ? (
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Reference</Text>
                <Text style={styles.rowValue}>{order.payment.reference}</Text>
              </View>
            ) : null}

            {unpaid ? (
              <Button
                label="Pay for this order"
                variant="success"
                fullWidth
                onPress={() => router.push({ pathname: '/payment', params: { orderId: order.id } })}
              />
            ) : null}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {canCancel ? (
              confirming ? (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmText}>
                    Cancel this order? Items return to the community pool and any simulated payment
                    is marked refunded.
                  </Text>
                  <View style={styles.confirmActions}>
                    <Button
                      label="Yes, cancel"
                      variant="danger"
                      size="sm"
                      loading={cancelling}
                      onPress={() => void cancel()}
                    />
                    <Button
                      label="Keep order"
                      variant="ghost"
                      size="sm"
                      onPress={() => setConfirming(false)}
                    />
                  </View>
                </View>
              ) : (
                <Button
                  label="Cancel order"
                  variant="danger"
                  fullWidth
                  onPress={() => setConfirming(true)}
                />
              )
            ) : null}
          </View>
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
  titleBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingBottom: 4,
  },
  layout: {
    gap: 16,
  },
  layoutWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  left: {
    flex: 2,
    gap: 16,
    minWidth: 300,
  },
  right: {
    flex: 1,
    gap: 16,
    minWidth: 260,
  },
  card: {
    gap: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  cardTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    letterSpacing: -0.3,
    color: Colors.ink,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 13,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
  },
  cancelledCopy: {
    flex: 1,
    gap: 2,
  },
  cancelledTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.danger,
  },
  cancelledText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
  timeline: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 11,
  },
  timelineMarkerCol: {
    alignItems: 'center',
    width: 20,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.lineStrong,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotDone: {
    borderColor: Colors.green,
    backgroundColor: Colors.green,
  },
  timelineDotActive: {
    borderColor: Colors.greenDark,
    shadowColor: Colors.green,
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: Colors.line,
  },
  timelineLineDone: {
    backgroundColor: Colors.green,
  },
  timelineCopy: {
    flex: 1,
    paddingBottom: 14,
    gap: 1,
  },
  timelineLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.muted,
  },
  timelineLabelDone: {
    fontFamily: Fonts.semibold,
    color: Colors.ink,
  },
  timelineMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 11,
    borderRadius: Radius.md,
    backgroundColor: Colors.blueSoft,
  },
  scheduleText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.blueDark,
  },
  items: {
    gap: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemCopy: {
    flex: 1,
    gap: 1,
  },
  itemName: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
  },
  itemMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  itemQty: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.muted,
  },
  itemTotal: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.navy,
    minWidth: 70,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.line,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.ink,
  },
  totalValue: {
    fontFamily: Fonts.extrabold,
    fontSize: 21,
    letterSpacing: -0.6,
    color: Colors.navy,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  addressText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.text,
  },
  addressMuted: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.muted,
  },
  noteBox: {
    padding: 11,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    gap: 2,
  },
  noteLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  noteText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.text,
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
    textAlign: 'right',
    flexShrink: 1,
  },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.danger,
  },
  confirmBox: {
    gap: 9,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
  },
  confirmText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
  confirmActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
