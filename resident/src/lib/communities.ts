/**
 * PIN-code directory used for the registration preview and PIN chips.
 * Account creation is validated again by POST /api/auth/register.
 */

import { ApiError, apiRequest } from '@/lib/api';

export type Community = {
  pinCode: string;
  name: string;
  area: string;
  city: string;
  state: string;
};

export const SAMPLE_COMMUNITIES: Community[] = [
  {
    pinCode: '600001',
    name: 'Green Meadows',
    area: 'Anna Nagar',
    city: 'Chennai',
    state: 'Tamil Nadu',
  },
  {
    pinCode: '600042',
    name: 'Lakeview Residency',
    area: 'Adyar',
    city: 'Chennai',
    state: 'Tamil Nadu',
  },
  {
    pinCode: '600096',
    name: 'Palm Grove Enclave',
    area: 'Velachery',
    city: 'Chennai',
    state: 'Tamil Nadu',
  },
];

export function findCommunityByPin(pinCode: string): Community | null {
  const clean = pinCode.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) return null;
  return SAMPLE_COMMUNITIES.find((community) => community.pinCode === clean) ?? null;
}

export function formatCommunityPlace(community: Community): string {
  return `${community.area}, ${community.city}`;
}

/**
 * Look up the live PIN community from the API. Returns null when the PIN is
 * valid but no community exists yet (registration will create one).
 */
export async function lookupCommunity(pinCode: string): Promise<Community | null> {
  const clean = pinCode.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) return null;

  try {
    const data = await apiRequest<{ community: Community }>(`/communities/lookup?pinCode=${clean}`);
    const community = data.community;
    if (!community?.pinCode || !community.name) return null;
    return {
      pinCode: community.pinCode,
      name: community.name,
      area: community.area ?? '',
      city: community.city ?? 'Chennai',
      state: community.state ?? 'Tamil Nadu',
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
