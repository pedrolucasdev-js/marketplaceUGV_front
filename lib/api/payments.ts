/** Integrações de pagamento: Stripe (checkout/Connect) e conta Asaas do vendedor. */
import type { Order } from './checkout';
import { request } from './client';

/**
 * Cria uma sessão de checkout do Stripe e retorna a URL de redirecionamento segura
 */
export async function createStripeCheckoutSession(payload: {
  items: Array<{ product_id: number; quantity: number }>;
  success_url?: string;
  cancel_url?: string;
}): Promise<{
  success: boolean;
  message: string;
  data: { url: string | null; sessionId: string };
}> {
  return request<{
    success: boolean;
    message: string;
    data: { url: string | null; sessionId: string };
  }>('/api/stripe/create-checkout-session', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Confirma o status de uma sessão de checkout do Stripe após o retorno do comprador e cria o pedido oficial
 */
export async function verifyStripeSession(
  sessionId: string
): Promise<{
  success: boolean;
  message: string;
  data: Order;
}> {
  return request<{
    success: boolean;
    message: string;
    data: Order;
  }>('/api/stripe/verify-session', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId }),
  });
}

/**
 * Solicita o reembolso no provedor que processou a compra.
 */
export async function requestOrderRefund(payload: {
  order_id: number;
  reason: string;
}, provider: 'asaas' | 'stripe' = 'stripe'): Promise<{
  success: boolean;
  message: string;
  data: Order;
}> {
  return request<{
    success: boolean;
    message: string;
    data: Order;
  }>(`/api/${provider}/refund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Registra o download dos arquivos 3D do pedido, revogando o direito ao reembolso
 */
export async function markOrderDownloaded(
  orderId: number,
  orderItemId?: number
): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>(`/api/orders/${orderId}/mark-downloaded`, {
    method: 'POST',
    body: JSON.stringify({ order_item_id: orderItemId }),
  });
}

/**
 * Cria uma sessão Stripe Connect para o formulário de recebimento no perfil
 */
export async function createStripeConnectAccountSession(): Promise<{ clientSecret: string; publishableKey: string }> {
  const response = await request<{ success: boolean; data: { clientSecret: string; publishableKey: string } }>(
    '/api/stripe/connect/account-session',
    { method: 'POST', cache: 'no-store' }
  );
  if (!response?.success || !response.data?.clientSecret || !response.data.publishableKey) {
    throw new Error('Não foi possível iniciar o cadastro de recebimento.');
  }
  return response.data;
}

export async function createStripeConnectAccount(): Promise<{
  success: boolean;
  message: string;
  data: { accountId: string; onboardingUrl: string };
}> {
  return request<{
    success: boolean;
    message: string;
    data: { accountId: string; onboardingUrl: string };
  }>('/api/stripe/connect/account', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export interface AsaasSellerStatus {
  state: 'unconfigured' | 'initializing' | 'needs_support' | 'pending' | 'approved';
  bankStatus?: string;
  documents?: Array<{
    id: string;
    type?: string;
    status: string;
    description: string;
    onboardingUrl: string | null;
    upload: boolean;
  }>;
}

export function getAsaasSellerStatus(signal?: AbortSignal) {
  return request<AsaasSellerStatus>('/api/asaas/seller-account', { cache: 'no-store', signal });
}

export function createAsaasSellerAccount(data: {
  name: string;
  cpfCnpj: string;
  mobilePhone: string;
  incomeValue: number;
  address: string;
  addressNumber: string;
  complement?: string;
  province: string;
  postalCode: string;
  birthDate?: string;
  companyType?: string;
}) {
  return request<AsaasSellerStatus>('/api/asaas/seller-account', { method: 'POST', body: JSON.stringify(data) });
}

export function uploadAsaasSellerDocument(id: string, file: File) {
  const body = new FormData();
  body.set('file', file);
  return request<{ success: boolean }>('/api/asaas/seller-account/documents/' + encodeURIComponent(id), { method: 'POST', body });
}

export interface IStripeConnectStatusData {
  hasAccount: boolean;
  accountId?: string | null;
  status: string;
  transfersEnabled?: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  disabledReason?: string | null;
  requirementsDetails?: string | null;
}

/**
 * Consulta o status da conta Stripe Connect do criador
 */
export async function getStripeConnectStatus(): Promise<{
  success: boolean;
  data: IStripeConnectStatusData;
}> {
  return request<{
    success: boolean;
    data: IStripeConnectStatusData;
  }>('/api/stripe/connect/status', {
    method: 'GET',
  });
}

/**
 * Sincroniza e atualiza o status da conta Stripe Connect do criador
 */
export async function syncStripeConnectStatus(): Promise<{
  success: boolean;
  message: string;
  data: IStripeConnectStatusData;
}> {
  return request<{
    success: boolean;
    message: string;
    data: IStripeConnectStatusData;
  }>('/api/stripe/connect/sync', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/**
 * Desconecta a conta Stripe Connect do criador para permitir conectar uma nova
 */
export async function disconnectStripeConnectAccount(): Promise<{
  success: boolean;
  message: string;
}> {
  return request<{
    success: boolean;
    message: string;
  }>('/api/stripe/connect/disconnect', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
