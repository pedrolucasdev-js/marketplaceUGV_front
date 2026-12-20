/** Pedidos, cotação e checkout Asaas. */
import { request } from './client';
import type { Product } from './products';
import type { User } from './session';

/* =========================================================================
 * MÓDULO DE PEDIDOS E NOTIFICAÇÕES DE VENDAS
 * ========================================================================= */

export interface OrderItem {
  order_item_id: number;
  order_id: number;
  product_id: number;
  seller_id?: number | null;
  quantity: number;
  price_at_purchase: number;
  robux_at_purchase?: number;
  platform_fee?: number;
  seller_amount?: number;
  downloaded_at?: string | null;
  created_at: string;
  product?: Product | null;
  seller?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
  } | null;
  order?: {
    order_id: number;
    transaction_code: string;
    status?: string;
    buyer?: {
      user_id: number;
      username: string;
      avatar_url?: string | null;
    } | null;
  } | null;
}

export interface Order {
  order_id: number;
  buyer_id: number;
  total_price: number;
  currency: string;
  total_robux?: number;
  status: string;
  transaction_code: string;
  stripe_session_id?: string | null;
  asaas_checkout_id?: string | null;
  stripe_payment_intent_id?: string | null;
  platform_fee?: number;
  refund_reason?: string | null;
  refunded_at?: string | null;
  downloaded_at?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  buyer?: User | null;
}

export interface Notification {
  notification_id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  order_id?: number | null;
  created_at: string;
}

/**
 * Realiza o checkout do carrinho e cria o pedido no banco de dados,
 * notificando os vendedores automaticamente
 */
type CheckoutItem = { product_id: number; quantity: number };

export interface CheckoutQuote {
  subtotal_cents: number;
  fee_amount_cents: number;
  /** Desconto do cupom (sai do valor dos produtos). */
  discount_cents?: number;
  coupon?: { code: string; description: string | null } | null;
  /** Motivo de o cupom informado não valer (a cotação continua válida sem ele). */
  coupon_error?: string | null;
  total_cents: number;
}

export function getCheckoutQuote(items: CheckoutItem[], signal?: AbortSignal, couponCode?: string) {
  return request<CheckoutQuote>('/api/settings/checkout-quote', {
    method: 'POST',
    body: JSON.stringify({ items, ...(couponCode ? { coupon_code: couponCode } : {}) }),
    signal,
  });
}

export function createAsaasCheckout(items: CheckoutItem[], expectedTotalCents: number, couponCode?: string) {
  return request<{ url: string }>('/api/asaas/checkout', {
    method: 'POST',
    body: JSON.stringify({
      items,
      expected_total_cents: expectedTotalCents,
      ...(couponCode ? { coupon_code: couponCode } : {}),
    }),
  });
}

/** Cliente voltou do Asaas sem pagar: encerra o checkout e devolve os itens à loja. */
export function cancelAsaasOrder(orderId: number) {
  return request<{ success: boolean; data: { cancelled: boolean } }>(`/api/asaas/orders/${orderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
