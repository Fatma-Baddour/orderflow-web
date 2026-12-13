import { Order, OrderStatus, PaginatedResponse } from '../types';
import { apiRequest } from './client';

export interface CreateOrderPayload {
  items: Array<{ productId: string; quantity: number }>;
  shippingNotes?: string;
}

export function createOrder(
  payload: CreateOrderPayload,
  idempotencyKey?: string,
): Promise<Order> {
  return apiRequest<Order>('/orders', {
    method: 'POST',
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    body: JSON.stringify(payload),
  });
}

export function fetchOrders(params: {
  page?: number;
  limit?: number;
  status?: OrderStatus;
} = {}): Promise<PaginatedResponse<Order>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.status) qs.set('status', params.status);

  const query = qs.toString();
  return apiRequest<PaginatedResponse<Order>>(`/orders${query ? `?${query}` : ''}`);
}

export function cancelOrder(id: string): Promise<Order> {
  return apiRequest<Order>(`/orders/${id}/cancel`, {
    method: 'PATCH',
  });
}

export function updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  return apiRequest<Order>(`/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
