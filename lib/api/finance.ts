/** Financeiro: saldo Asaas do vendedor, saques e financeiro da plataforma. */
import { request } from './client';

export type AsaasSellerFinance = { state: 'unconfigured' } | {
  state: 'ready';
  balance: number;
  received: number;
  pending: number;
  pendingWithoutAmount: number;
  updatedAt: string;
};

export function getAsaasSellerFinance(signal?: AbortSignal) {
  return request<AsaasSellerFinance>('/api/asaas/seller-finance', { cache: 'no-store', signal });
}

export type WithdrawalStatus = 'requested' | 'processing' | 'done' | 'failed' | 'cancelled';

export interface SellerWithdrawal {
  id: number;
  value: number;
  status: WithdrawalStatus;
  pixKey: string;
  failureReason: string | null;
  requestedAt: string;
  completedAt: string | null;
}

export type PixKeyType = 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP';
export type WithdrawalDestination = 'pix_key' | 'account_holder';

export interface SellerWithdrawalsData {
  accountReady: boolean;
  pixKey: { masked: string; type: PixKeyType } | null;
  /** CPF/CNPJ do titular da conta Asaas, disponível como destino de saque. */
  accountHolder: { masked: string; type: 'CPF' | 'CNPJ' } | null;
  minValue: number;
  totals: { withdrawn: number; inProgress: number };
  withdrawals: SellerWithdrawal[];
}

/** Histórico de saques do vendedor (o servidor atualiza os pendentes junto ao Asaas). */
export function getSellerWithdrawals(signal?: AbortSignal) {
  return request<SellerWithdrawalsData>('/api/asaas/withdrawals', { cache: 'no-store', signal });
}

/** Pede um saque via Pix para a chave do perfil. Exige a senha da conta. */
export function requestSellerWithdrawal(valueCents: number, password: string, destination: WithdrawalDestination) {
  return request<{ success: boolean; data: SellerWithdrawal }>('/api/asaas/withdrawals', {
    method: 'POST',
    body: JSON.stringify({ value_cents: valueCents, password, destination }),
  });
}

/** Cadastra ou troca a chave Pix de saque. Exige a senha da conta. */
export function updateWithdrawalPixKey(pixKey: string, password: string) {
  return request<{ success: boolean; data: { masked: string; type: PixKeyType } }>('/api/asaas/withdrawals/pix-key', {
    method: 'PUT',
    body: JSON.stringify({ pix_key: pixKey, password }),
  });
}

export type PlatformFinancePeriod = '7d' | '30d' | '90d' | '365d' | 'all';

export interface PlatformFinanceData {
  period: PlatformFinancePeriod;
  generatedAt: string;
  mainAccountBalance: number | null;
  totals: {
    orders: number;
    gross: number;
    platformRevenue: number;
    sellersShare: number;
    averageTicket: number;
    refunds: number;
    refunded: number;
    withdrawn: number;
    activeSellers: number;
  };
  daily: { date: string; gross: number; platformRevenue: number }[];
  sellers: {
    sellerId: number;
    username: string;
    avatarUrl: string | null;
    orders: number;
    gross: number;
    platformFee: number;
    sellerAmount: number;
    refunded: number;
    withdrawn: number;
  }[];
}

/** Resumo financeiro da plataforma (somente Master/admin). */
export function getPlatformFinance(period: PlatformFinancePeriod, signal?: AbortSignal) {
  return request<PlatformFinanceData>(`/api/asaas/platform-finance?period=${period}`, { cache: 'no-store', signal });
}
