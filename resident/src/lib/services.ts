import { apiRequest } from '@/lib/api';
import type { ApiEnquiry, ApiService } from '@/lib/types';

export async function fetchServices(): Promise<ApiService[]> {
  const data = await apiRequest<{ services: ApiService[] }>('/services');
  return data.services;
}

export type EnquiryInput = {
  contactPhone: string;
  addressText?: string;
  preferredDate?: string;
  notes?: string;
};

export async function createEnquiry(
  token: string,
  serviceId: string,
  input: EnquiryInput
): Promise<ApiEnquiry> {
  const data = await apiRequest<{ enquiry: ApiEnquiry }>(
    `/services/${encodeURIComponent(serviceId)}/enquiries`,
    { method: 'POST', token, body: input }
  );
  return data.enquiry;
}

export async function fetchMyEnquiries(token: string): Promise<ApiEnquiry[]> {
  const data = await apiRequest<{ enquiries: ApiEnquiry[] }>('/services/enquiries/mine', { token });
  return data.enquiries;
}
