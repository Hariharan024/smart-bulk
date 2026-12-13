import { apiRequest } from '@/lib/api';
import type { ApiAddress } from '@/lib/types';

export type AddressInput = {
  label?: string;
  line1: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode: string;
  phone?: string;
  isDefault?: boolean;
};

type AddressResponse = { addresses: ApiAddress[] };

export async function fetchAddresses(token: string): Promise<ApiAddress[]> {
  const data = await apiRequest<AddressResponse>('/addresses', { token });
  return data.addresses;
}

export async function createAddress(token: string, input: AddressInput): Promise<ApiAddress[]> {
  const data = await apiRequest<AddressResponse>('/addresses', {
    method: 'POST',
    token,
    body: input,
  });
  return data.addresses;
}

export async function updateAddress(
  token: string,
  id: string,
  input: Partial<AddressInput>
): Promise<ApiAddress[]> {
  const data = await apiRequest<AddressResponse>(`/addresses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: input,
  });
  return data.addresses;
}

export async function deleteAddress(token: string, id: string): Promise<ApiAddress[]> {
  const data = await apiRequest<AddressResponse>(`/addresses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
  return data.addresses;
}

export async function setDefaultAddress(token: string, id: string): Promise<ApiAddress[]> {
  const data = await apiRequest<AddressResponse>(`/addresses/${encodeURIComponent(id)}/default`, {
    method: 'POST',
    token,
  });
  return data.addresses;
}

export function formatAddress(address: ApiAddress): string {
  return [address.line1, address.line2, address.city, address.state, address.pincode]
    .filter(Boolean)
    .join(', ');
}
