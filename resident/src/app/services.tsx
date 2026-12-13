import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { PageTitle } from '@/components/page-title';
import { ScreenShell } from '@/components/screen-shell';
import { ServiceCard } from '@/components/service-card';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { fetchAddresses, formatAddress } from '@/lib/addresses';
import { useAuth } from '@/lib/auth';
import { createEnquiry, fetchMyEnquiries, fetchServices } from '@/lib/services';
import type { ApiEnquiry, ApiService } from '@/lib/types';

function formatDate(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ServicesScreen() {
  const { token, user } = useAuth();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const tablet = width >= 720;
  const columns = wide ? 3 : tablet ? 2 : 1;

  const [services, setServices] = useState<ApiService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);

  const [selected, setSelected] = useState<ApiService | null>(null);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<ApiEnquiry[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchServices()
      .then((rows) => {
        if (active) {
          setServices(rows);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load services.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchMyEnquiries(token)
      .then((rows) => {
        if (active) setEnquiries(rows);
      })
      .catch(() => {
        /* Enquiries are optional on this page. */
      });
    return () => {
      active = false;
    };
  }, [token]);

  const categories = useMemo(() => {
    const set = new Set(services.map((row) => row.category));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [services]);

  const visible = category ? services.filter((row) => row.category === category) : services;

  async function openBooking(service: ApiService) {
    setSelected(service);
    setFormError(null);
    setPreferredDate('');
    setNotes('');
    setPhone(user?.phone ?? '');
    setAddress(user?.address ?? '');
    if (token) {
      try {
        const list = await fetchAddresses(token);
        const preferred = list.find((row) => row.isDefault) ?? list[0];
        if (preferred) setAddress(formatAddress(preferred));
      } catch {
        /* Fall back to the profile address. */
      }
    }
  }

  async function submit() {
    if (!token || !selected) return;
    if (phone.trim().length < 8) {
      setFormError('Enter a contact phone number so the provider can reach you.');
      return;
    }
    if (preferredDate.trim() && Number.isNaN(new Date(preferredDate.trim()).getTime())) {
      setFormError('Use a date like 2026-12-20.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const enquiry = await createEnquiry(token, selected.id, {
        contactPhone: phone.trim(),
        addressText: address.trim() || undefined,
        preferredDate: preferredDate.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setEnquiries((current) => [enquiry, ...current]);
      setSelected(null);
      setNotice(`Enquiry sent to ${selected.name}. They will call you on ${phone.trim()}.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send this enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenShell>
      <PageTitle
        eyebrow="Home help"
        title="Services near your community"
        subtitle="Vetted local providers for cleaning, repairs and more. Send an enquiry and they call you back."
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

      {categories.length > 0 ? (
        <View style={styles.chips}>
          <Pressable
            onPress={() => setCategory(null)}
            style={[styles.chip, category === null && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: category === null }}
          >
            <Text style={[styles.chipText, category === null && styles.chipTextActive]}>All</Text>
          </Pressable>
          {categories.map((row) => {
            const active = category === row;
            return (
              <Pressable
                key={row}
                onPress={() => setCategory(active ? null : row)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{row}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {loading ? (
        <Text style={styles.state}>Loading services…</Text>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : visible.length === 0 ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>No services listed in this category yet.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {visible.map((service) => (
            <View key={service.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
              <ServiceCard service={service} onBook={(row) => void openBooking(row)} />
            </View>
          ))}
        </View>
      )}

      <View style={styles.enquiries}>
        <Text style={styles.sectionTitle}>My enquiries</Text>
        {!token ? (
          <Text style={styles.state}>Sign in to send a booking enquiry and track it here.</Text>
        ) : enquiries.length === 0 ? (
          <Text style={styles.state}>No enquiries yet. Pick a service above to get started.</Text>
        ) : (
          <View style={styles.enquiryList}>
            {enquiries.map((enquiry) => (
              <View key={enquiry.id} style={styles.enquiryCard}>
                <View style={styles.enquiryTop}>
                  <View style={styles.enquiryCopy}>
                    <Text style={styles.enquiryName}>
                      {enquiry.service?.name ?? 'Service enquiry'}
                    </Text>
                    <Text style={styles.enquiryMeta}>
                      {formatDate(enquiry.createdAt)}
                      {enquiry.preferredDate
                        ? ` · preferred ${formatDate(enquiry.preferredDate)}`
                        : ''}
                    </Text>
                  </View>
                  <StatusBadge status={enquiry.status} />
                </View>
                <Text style={styles.enquiryDetail}>
                  Contact {enquiry.contactPhone}
                  {enquiry.addressText ? ` · ${enquiry.addressText}` : ''}
                </Text>
                {enquiry.notes ? <Text style={styles.enquiryNotes}>{enquiry.notes}</Text> : null}
              </View>
            ))}
          </View>
        )}
      </View>

      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <View style={styles.modalCopy}>
                <Text style={styles.modalEyebrow}>{selected?.category}</Text>
                <Text style={styles.modalTitle}>{selected?.name}</Text>
              </View>
              <Pressable
                onPress={() => setSelected(null)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={20} color={Colors.muted} />
              </Pressable>
            </View>

            {!token ? (
              <Text style={styles.state}>Sign in to send an enquiry for this service.</Text>
            ) : (
              <>
                <TextField
                  label="Contact phone"
                  placeholder="10-digit mobile"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={20}
                />
                <TextField
                  label="Address (optional)"
                  placeholder="Flat, building, area"
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  maxLength={240}
                />
                <TextField
                  label="Preferred date (optional)"
                  placeholder="2026-12-20"
                  value={preferredDate}
                  onChangeText={setPreferredDate}
                  maxLength={20}
                />
                <TextField
                  label="Notes (optional)"
                  placeholder="What needs doing?"
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  maxLength={300}
                />

                {formError ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color={Colors.danger} />
                    <Text style={styles.errorText}>{formError}</Text>
                  </View>
                ) : null}

                <View style={styles.modalActions}>
                  <Button
                    label="Send enquiry"
                    loading={submitting}
                    onPress={() => void submit()}
                  />
                  <Button label="Cancel" variant="ghost" onPress={() => setSelected(null)} />
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    lineHeight: 17,
    color: Colors.greenDark,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  chipActive: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blueSoft,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.text,
  },
  chipTextActive: {
    color: Colors.blueDark,
    fontFamily: Fonts.semibold,
  },
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 12,
  },
  errorCard: {
    padding: 20,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    backgroundColor: Colors.dangerSoft,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.danger,
  },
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
  enquiries: {
    marginTop: 38,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    letterSpacing: -0.4,
    color: Colors.ink,
  },
  enquiryList: {
    gap: 10,
  },
  enquiryCard: {
    gap: 6,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
  },
  enquiryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  enquiryCopy: {
    flex: 1,
    gap: 2,
  },
  enquiryName: {
    fontFamily: Fonts.semibold,
    fontSize: 13.5,
    color: Colors.ink,
  },
  enquiryMeta: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    color: Colors.muted,
  },
  enquiryDetail: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.text,
  },
  enquiryNotes: {
    fontFamily: Fonts.regular,
    fontSize: 11.5,
    fontStyle: 'italic',
    color: Colors.muted,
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
    maxWidth: 520,
    maxHeight: '90%',
    gap: 12,
    padding: 22,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalCopy: {
    flex: 1,
    gap: 2,
  },
  modalEyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.blue,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 19,
    letterSpacing: -0.4,
    color: Colors.ink,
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
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
});
