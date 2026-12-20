/** Pedidos personalizados. */
import { request } from './client';

/**
 * MÓDULO DE PEDIDOS PERSONALIZADOS UGC & CHAT
 */
export interface BackendCustomOrder {
  custom_order_id: number;
  buyer_id: number;
  seller_id: number;
  product_id?: number | null;
  title: string;
  category: string;
  description: string;
  budget?: number | null;
  currency: string;
  deadline_days?: number | null;
  reference_images?: string[] | null;
  contact_method?: string | null;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';
  seller_notes?: string | null;
  created_at: string;
  updated_at: string;
  buyer?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    email: string;
  };
  seller?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    email: string;
  };
}

export async function createBackendCustomOrder(payload: {
  seller_id: number;
  product_id?: number;
  title: string;
  category?: string;
  description: string;
  budget?: number;
  currency?: string;
  deadline_days?: number;
  reference_images?: string[];
}): Promise<{ success: boolean; data: BackendCustomOrder; message?: string }> {
  return request<{ success: boolean; data: BackendCustomOrder; message?: string }>(
    '/api/custom-orders',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function getSellerBackendCustomOrders(): Promise<{
  success: boolean;
  data: BackendCustomOrder[];
}> {
  return request<{ success: boolean; data: BackendCustomOrder[] }>(
    '/api/custom-orders/seller-orders',
    { method: 'GET' }
  );
}

export async function updateBackendCustomOrderStatus(
  id: number,
  status: string,
  seller_notes?: string
): Promise<{ success: boolean; data: BackendCustomOrder; message?: string }> {
  return request<{ success: boolean; data: BackendCustomOrder; message?: string }>(
    `/api/custom-orders/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, seller_notes }),
    }
  );
}
