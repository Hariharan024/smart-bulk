import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { SectionHeading } from '@/components/section-heading';
import { ServiceCard } from '@/components/service-card';
import { Button } from '@/components/ui/button';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { fetchServices } from '@/lib/services';
import type { ApiService } from '@/lib/types';

export function ServicesSection({ limit }: { limit?: number }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const tablet = width >= 720;
  const columns = wide ? 3 : tablet ? 2 : 1;

  const [services, setServices] = useState<ApiService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchServices()
      .then((data) => {
        if (active) {
          setServices(data);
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

  const visible = limit ? services.slice(0, limit) : services;

  return (
    <View>
      <SectionHeading
        eyebrow="Home help"
        title="Find trusted services"
        subtitle="Vetted local providers for the jobs around your home — book a visit with your community."
        action="View all"
        onAction={() => router.push('/services')}
      />

      {loading ? (
        <Text style={styles.state}>Loading services…</Text>
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Button label="Retry" variant="secondary" size="sm" onPress={() => router.push('/services')} />
        </View>
      ) : visible.length === 0 ? (
        <View style={styles.errorCard}>
          <Ionicons name="construct-outline" size={24} color={Colors.faint} />
          <Text style={styles.errorText}>No services are listed yet.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {visible.map((service) => (
            <View key={service.id} style={[styles.cell, { width: `${100 / columns}%` }]}>
              <ServiceCard service={service} onBook={() => router.push('/services')} />
            </View>
          ))}
        </View>
      )}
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
  state: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
    paddingVertical: 16,
  },
  errorCard: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.dangerLine,
    borderRadius: Radius.lg,
    padding: 20,
  },
  errorText: {
    fontFamily: Fonts.medium,
    fontSize: 12.5,
    color: Colors.danger,
    textAlign: 'center',
  },
});
