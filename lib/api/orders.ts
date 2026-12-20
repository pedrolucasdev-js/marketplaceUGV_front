/** Downloads de compras e histórico de pedidos. */
import type { Order } from './checkout';
import { getDownload3DUrl, request } from './client';

export async function fetchPurchasedFile(productId: number, options?: { fileIndex?: number; filename?: string }) {
  const token = window.localStorage.getItem('ugc_auth_token');
  const url = getDownload3DUrl(productId, options);
  const response = await fetch(url, { cache: 'no-store', headers: token ? { Authorization: 'Bearer ' + token } : {} });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Não foi possível baixar este arquivo.');
  }
  const quotedName = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1];
  return { blob: await response.blob(), filename: quotedName ? decodeURIComponent(quotedName) : options?.filename || 'entregavel' };
}

export async function downloadProductFile(productId: number) {
  const { blob, filename } = await fetchPurchasedFile(productId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function checkoutOrder(
  items: Array<{ product_id: number; quantity: number }>
): Promise<{ success: boolean; data: Order; message: string }> {
  return request<{ success: boolean; data: Order; message: string }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function getMyOrders(): Promise<{ success: boolean; data: Order[] }> {
  return request<{ success: boolean; data: Order[] }>('/api/orders/my-orders', {
    method: 'GET',
  });
}
