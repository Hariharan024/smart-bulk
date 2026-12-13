import { apiRequest } from '@/lib/api';
import type { ApiOrder } from '@/lib/types';

const tokenHeader = (token: string) => token;

export async function fetchOrders(token: string): Promise<ApiOrder[]> {
  const data = await apiRequest<{ orders: ApiOrder[] }>('/orders', { token });
  return data.orders;
}

export async function fetchOrder(token: string, id: string): Promise<ApiOrder> {
  const data = await apiRequest<{ order: ApiOrder }>(`/orders/${encodeURIComponent(id)}`, { token });
  return data.order;
}

export async function placeOrder(
  token: string,
  input: { deliveryAddress?: string; notes?: string }
): Promise<ApiOrder> {
  const data = await apiRequest<{ order: ApiOrder }>('/orders', {
    method: 'POST',
    token: tokenHeader(token),
    body: input,
  });
  return data.order;
}

export type PayMethod = 'SIMULATED_UPI' | 'SIMULATED_CARD' | 'CASH_ON_DELIVERY';

export async function payOrder(token: string, id: string, method: PayMethod): Promise<ApiOrder> {
  const data = await apiRequest<{ order: ApiOrder }>(`/orders/${encodeURIComponent(id)}/pay`, {
    method: 'POST',
    token,
    body: { method },
  });
  return data.order;
}

export async function cancelOrder(token: string, id: string): Promise<ApiOrder> {
  const data = await apiRequest<{ order: ApiOrder }>(`/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    token,
  });
  return data.order;
}
