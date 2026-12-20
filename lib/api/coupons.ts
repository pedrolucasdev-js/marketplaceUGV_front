/** Cupons de desconto (gestão exclusiva do Master). */
import { request } from './client';

/* =========================================================================
 * CUPONS DE DESCONTO (gestão exclusiva do Master)
 * ========================================================================= */

export interface Coupon {
  coupon_id: number;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  max_discount_cents: number | null;
  min_order_cents: number;
  max_uses: number | null;
  max_uses_per_user: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  uses: number;
}

export type CouponPayload = Partial<Omit<Coupon, 'coupon_id' | 'created_at' | 'uses'>>;

export function getCoupons() {
  return request<{ success: boolean; data: Coupon[] }>('/api/coupons', { method: 'GET' });
}

export function createCoupon(payload: CouponPayload) {
  return request<{ success: boolean; data: Coupon; message: string }>('/api/coupons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCoupon(id: number, payload: CouponPayload) {
  return request<{ success: boolean; data: Coupon; message: string }>(`/api/coupons/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCoupon(id: number) {
  return request<{ success: boolean; message: string; data: { deleted: boolean; deactivated: boolean } }>(
    `/api/coupons/${id}`,
    { method: 'DELETE' }
  );
}
