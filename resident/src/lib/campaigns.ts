import { apiRequest } from '@/lib/api';
import type { ApiCampaign } from '@/lib/types';

export async function fetchCampaigns(token: string): Promise<ApiCampaign[]> {
  const data = await apiRequest<{ campaigns: ApiCampaign[] }>('/campaigns', { token });
  return data.campaigns;
}

export async function fetchCampaign(token: string, id: string): Promise<ApiCampaign> {
  const data = await apiRequest<{ campaign: ApiCampaign }>(`/campaigns/${encodeURIComponent(id)}`, {
    token,
  });
  return data.campaign;
}

export async function joinCampaign(
  token: string,
  id: string,
  quantity: number
): Promise<ApiCampaign> {
  const data = await apiRequest<{ campaign: ApiCampaign }>(
    `/campaigns/${encodeURIComponent(id)}/join`,
    { method: 'POST', token, body: { quantity } }
  );
  return data.campaign;
}

export async function leaveCampaign(token: string, id: string): Promise<ApiCampaign> {
  const data = await apiRequest<{ campaign: ApiCampaign }>(
    `/campaigns/${encodeURIComponent(id)}/join`,
    { method: 'DELETE', token }
  );
  return data.campaign;
}
