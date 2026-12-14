import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { fetchCampaigns, joinCampaign, leaveCampaign } from '@/lib/campaigns';
import { isCampaignJoinable, isCampaignLeaveable, isDeadlinePassed } from '@/lib/campaign-rules';
import { productImageSource } from '@/lib/product-images';
import { toProductView } from '@/lib/types';
import type { ApiCampaign } from '@/lib/types';

function money(value: number | string) {
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

function daysLeft(deadline: string) {
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return 'Deadline passed';
  const days = Math.ceil(diff / 86400000);
  return days === 1 ? '1 day left' : `${days} days left`;
}

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

function campaignStatusNote(campaign: ApiCampaign) {
  if (
    (campaign.status === 'OPEN' || campaign.status === 'QUORUM_REACHED') &&
    isDeadlinePassed(campaign.deadline)
  ) {
    return 'Deadline passed — joining is closed.';
  }
  switch (campaign.status) {
    case 'ORDERED':
      return 'Order placed — changes are closed.';
    case 'CLOSED':
      return 'Closed by your admin.';
    case 'CANCELLED':
      return 'Campaign cancelled.';
    case 'DRAFT':
      return 'Not published yet.';
    default:
      return 'Joining closed.';
  }
}

export function PoolsSection({ limit }: { limit?: number }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  const [campaigns, setCampaigns] = useState<ApiCampaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ApiCampaign | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState<{ id: string; action: 'join' | 'leave' } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [leaveTarget, setLeaveTarget] = useState<ApiCampaign | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const busy = pending !== null;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCampaigns(token);
      setCampaigns(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load pools.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function clearCardError(campaignId: string) {
    setCardErrors((current) => {
      if (!(campaignId in current)) return current;
      const next = { ...current };
      delete next[campaignId];
      return next;
    });
  }

  function openJoin(campaign: ApiCampaign) {
    if (pending || !isCampaignJoinable(campaign)) return;
    setSelected(campaign);
    setQuantity(campaign.joinedQuantity > 0 ? campaign.joinedQuantity : 1);
    setModalError(null);
    clearCardError(campaign.id);
  }

  async function submitJoin() {
    if (!token || !selected || pending) return;
    if (!isCampaignJoinable(selected)) {
      setModalError('This pool is no longer taking joins.');
      return;
    }
    const target = selected;
    setPending({ id: target.id, action: 'join' });
    setModalError(null);
    try {
      const updated = await joinCampaign(token, target.id, quantity);
      setCampaigns((current) => current.map((row) => (row.id === updated.id ? updated : row)));
      clearCardError(target.id);
      setSelected(null);
    } catch (err) {
      const message = errorMessage(err, 'Could not join this pool.');
      setModalError(message);
      setCardErrors((current) => ({ ...current, [target.id]: message }));
    } finally {
      setPending(null);
    }
  }

  function askLeave(campaign: ApiCampaign) {
    if (pending || !isCampaignLeaveable(campaign)) return;
    setLeaveTarget(campaign);
    setLeaveError(null);
    clearCardError(campaign.id);
  }

  function closeLeave() {
    if (pending) return;
    setLeaveTarget(null);
    setLeaveError(null);
  }

  async function confirmLeave() {
    if (!token || !leaveTarget || pending) return;
    const target = leaveTarget;
    setPending({ id: target.id, action: 'leave' });
    setLeaveError(null);
    try {
      const updated = await leaveCampaign(token, target.id);
      setCampaigns((current) => current.map((row) => (row.id === updated.id ? updated : row)));
      clearCardError(target.id);
      setLeaveTarget(null);
    } catch (err) {
      const message = errorMessage(err, 'Could not leave this pool.');
      setLeaveError(message);
      setCardErrors((current) => ({ ...current, [target.id]: message }));
    } finally {
      setPending(null);
    }
  }

  if (!user) {
    return (
      <View style={styles.signInCard}>
        <Ionicons name="people-outline" size={26} color={Colors.blue} />
        <Text style={styles.signInTitle}>Sign in to see pools near you</Text>
        <Text style={styles.signInText}>
          Your PIN code links you to the bulk pools open in your community.
        </Text>
        <Button label="Sign in" onPress={() => router.push('/login')} />
      </View>
    );
  }

  if (loading && campaigns.length === 0) {
    return <Text style={styles.stateText}>Loading pools…</Text>;
  }

  if (error) {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorText}>{error}</Text>
        <Button label="Retry" variant="secondary" size="sm" onPress={() => void load()} />
      </View>
    );
  }

  const joinable = campaigns.filter((campaign) => isCampaignJoinable(campaign));
  const past = campaigns.filter((campaign) => !isCampaignJoinable(campaign));
  const visibleJoinable = limit ? joinable.slice(0, limit) : joinable;
  const visiblePast = limit ? [] : past;

  if (visibleJoinable.length === 0 && visiblePast.length === 0) {
    return (
      <View style={styles.signInCard}>
        <Ionicons name="cube-outline" size={26} color={Colors.faint} />
        <Text style={styles.signInTitle}>No open pools right now</Text>
        <Text style={styles.signInText}>
          New community pools open every week. Check back soon or ask your admin to start one.
        </Text>
      </View>
    );
  }

  function renderCard(campaign: ApiCampaign) {
    const product = toProductView(campaign.product);
    const imageSource = productImageSource(product);
    const pct = Math.round((campaign.progress || 0) * 100);
    const mrp = product.mrp > product.price ? product.mrp : null;
    const canJoin = isCampaignJoinable(campaign);
    const canLeave = isCampaignLeaveable(campaign);
    const cardError = cardErrors[campaign.id];
    const isPending = pending?.id === campaign.id;
    return (
      <View key={campaign.id} style={[styles.cell, { width: wide ? '50%' : '100%' }]}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View style={[styles.thumb, { backgroundColor: product.tint }]}>
              {imageSource ? (
                <Image source={imageSource} style={styles.thumbImage} contentFit="cover" />
              ) : (
                <Text style={styles.thumbEmoji}>{product.emoji}</Text>
              )}
            </View>
            <View style={styles.headCopy}>
              <Text style={styles.title} numberOfLines={1}>
                {campaign.title}
              </Text>
              <Text style={styles.meta}>
                {product.unit} · {campaign.community.name} · {campaign.community.pinCode}
              </Text>
            </View>
            {!canJoin ? (
              <StatusBadge status={campaign.status} />
            ) : campaign.isJoined ? (
              <View style={styles.joinedChip}>
                <Ionicons name="checkmark" size={12} color={Colors.greenDark} />
                <Text style={styles.joinedText}>Joined</Text>
              </View>
            ) : (
              <View style={styles.savingChip}>
                <Text style={styles.savingText}>
                  {mrp ? `${Math.round(((mrp - product.price) / mrp) * 100)}% off` : 'Pool'}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{money(campaign.unitPrice)}</Text>
            {mrp ? <Text style={styles.mrp}>{money(mrp)}</Text> : null}
            <Text style={styles.unit}>/ {product.unit}</Text>
          </View>

          <View style={styles.progressHead}>
            <Text style={styles.progressText}>
              <Text style={styles.progressStrong}>{campaign.totalQuantity}</Text> of{' '}
              {campaign.targetQuantity} units · {campaign.participantCount} neighbours
            </Text>
            <Text style={styles.progressPct}>{pct}%</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct}%` }]} />
          </View>

          <View style={styles.footer}>
            <View style={styles.closesRow}>
              <Ionicons name="time-outline" size={13} color={Colors.muted} />
              <Text style={styles.closesText}>{daysLeft(campaign.deadline)}</Text>
            </View>
            {campaign.isJoined ? (
              <View style={styles.joinedActions}>
                <Text style={styles.joinedQty}>You: {campaign.joinedQuantity}</Text>
                {canJoin ? (
                  <Button
                    label="Update"
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    loading={isPending && pending?.action === 'join'}
                    onPress={() => openJoin(campaign)}
                  />
                ) : null}
                {canLeave ? (
                  <Button
                    label="Leave"
                    variant="danger"
                    size="sm"
                    disabled={busy}
                    loading={isPending && pending?.action === 'leave'}
                    onPress={() => askLeave(campaign)}
                  />
                ) : null}
              </View>
            ) : canJoin ? (
              <Button
                label="Join pool"
                variant="success"
                size="sm"
                disabled={busy}
                loading={isPending && pending?.action === 'join'}
                onPress={() => openJoin(campaign)}
              />
            ) : null}
          </View>

          {!canJoin ? <Text style={styles.cardNote}>{campaignStatusNote(campaign)}</Text> : null}
          {cardError ? <Text style={styles.cardError}>{cardError}</Text> : null}
        </View>
      </View>
    );
  }

  return (
    <View>
      {visibleJoinable.length > 0 ? (
        <View style={styles.grid}>{visibleJoinable.map(renderCard)}</View>
      ) : (
        <Text style={styles.noOpenText}>No open pools right now.</Text>
      )}

      {visiblePast.length > 0 ? (
        <View style={styles.pastBlock}>
          <Text style={styles.pastTitle}>Past pools</Text>
          <Text style={styles.pastText}>
            Ordered, closed or past-deadline pools. Joining and updates are closed — you can still
            leave a pool that has not been ordered.
          </Text>
          <View style={styles.grid}>{visiblePast.map(renderCard)}</View>
        </View>
      ) : null}

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!busy) setSelected(null);
        }}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => {
            if (!busy) setSelected(null);
          }}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>{selected?.title}</Text>
            <Text style={styles.modalText}>
              Choose how many units you want to add to this pool. You can update or leave any time
              before the deadline.
            </Text>

            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>Quantity</Text>
              <QuantityStepper
                value={quantity}
                size="md"
                onIncrement={() => setQuantity((value) => Math.min(99, value + 1))}
                onDecrement={() => setQuantity((value) => Math.max(1, value - 1))}
                label="Pool quantity"
              />
            </View>

            <View style={styles.modalSummary}>
              <Text style={styles.modalSummaryLabel}>Estimated total</Text>
              <Text style={styles.modalSummaryValue}>
                {selected ? money(Number(selected.unitPrice) * quantity) : '—'}
              </Text>
            </View>

            {modalError ? <Text style={styles.errorText}>{modalError}</Text> : null}

            <Button
              label="Confirm join"
              loading={pending?.action === 'join'}
              disabled={busy}
              fullWidth
              onPress={() => void submitJoin()}
            />
            <Button
              label="Cancel"
              variant="ghost"
              fullWidth
              disabled={busy}
              onPress={() => setSelected(null)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={Boolean(leaveTarget)}
        transparent
        animationType="fade"
        onRequestClose={closeLeave}
      >
        <Pressable style={styles.backdrop} onPress={closeLeave}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Leave this pool?</Text>
            <Text style={styles.modalText}>
              {`Leaving removes your ${leaveTarget?.joinedQuantity ?? 0} unit(s) from "${
                leaveTarget?.title ?? 'this pool'
              }". You can rejoin while the pool is still open.`}
            </Text>

            {leaveError ? <Text style={styles.errorText}>{leaveError}</Text> : null}

            <Button
              label="Leave pool"
              variant="danger"
              fullWidth
              loading={pending?.action === 'leave'}
              disabled={busy}
              onPress={() => void confirmLeave()}
            />
            <Button
              label="Keep my spot"
              variant="ghost"
              fullWidth
              disabled={busy}
              onPress={closeLeave}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -8,
    marginBottom: -16,
  },
  cell: {
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  card: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: Radius.lg,
    padding: 16,
    gap: 10,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbEmoji: {
    fontSize: 24,
  },
  headCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: 14.5,
    color: Colors.ink,
  },
  meta: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  savingChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.greenSoft,
  },
  savingText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.greenDark,
  },
  joinedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blueSoft,
  },
  joinedText: {
    fontFamily: Fonts.semibold,
    fontSize: 10.5,
    color: Colors.blueDark,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
  },
  price: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    letterSpacing: -0.5,
    color: Colors.navy,
  },
  mrp: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.faint,
    textDecorationLine: 'line-through',
  },
  unit: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  progressText: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.text,
  },
  progressStrong: {
    fontFamily: Fonts.semibold,
    color: Colors.greenDark,
  },
  progressPct: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    color: Colors.greenDark,
  },
  track: {
    height: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: Colors.green,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  closesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  closesText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.muted,
  },
  joinedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  joinedQty: {
    fontFamily: Fonts.semibold,
    fontSize: 11.5,
    color: Colors.greenDark,
  },
  signInCard: {
    alignItems: 'center',
    gap: 9,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    padding: 28,
  },
  signInTitle: {
    fontFamily: Fonts.semibold,
    fontSize: 15,
    color: Colors.ink,
  },
  signInText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.muted,
    textAlign: 'center',
    maxWidth: 460,
  },
  stateText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 16,
  },
  errorCard: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    borderRadius: Radius.lg,
    padding: 20,
  },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.danger,
    textAlign: 'center',
  },
  cardNote: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.muted,
  },
  cardError: {
    fontFamily: Fonts.medium,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.danger,
  },
  noOpenText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.muted,
    paddingVertical: 12,
  },
  pastBlock: {
    marginTop: 26,
    gap: 6,
  },
  pastTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
    color: Colors.ink,
  },
  pastText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.muted,
    marginBottom: 10,
    maxWidth: 620,
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(11, 31, 58, 0.45)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    gap: 12,
    padding: 22,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    letterSpacing: -0.5,
    color: Colors.ink,
  },
  modalText: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.muted,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qtyLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 13,
    color: Colors.text,
  },
  modalSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  modalSummaryLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12.5,
    color: Colors.muted,
  },
  modalSummaryValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.navy,
  },
});
