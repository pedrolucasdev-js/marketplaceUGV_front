/** Configurações e taxas da plataforma. */
import { request } from './client';

export interface PlatformSettingsData {
  id: number;
  setting_key: string;
  fee_amount_cents: number;
  is_active: boolean;
  description?: string | null;
  updated_by_user_id?: number | null;
  created_at: string;
  updated_at: string;
}

export async function getPlatformSettings(): Promise<{ success: boolean; data: PlatformSettingsData }> {
  return request<{ success: boolean; data: PlatformSettingsData }>('/api/settings', {
    method: 'GET',
  });
}

/** Taxa fixa da plataforma em vigor (pública), cobrada do cliente uma vez por pedido. */
export async function getPlatformFee(): Promise<{ success: boolean; data: { fee_amount_cents: number } }> {
  return request<{ success: boolean; data: { fee_amount_cents: number } }>('/api/settings/fee', {
    method: 'GET',
  });
}

export async function updatePlatformSettings(
  fee_amount_cents: number
): Promise<{ success: boolean; data: PlatformSettingsData; message: string }> {
  return request<{ success: boolean; data: PlatformSettingsData; message: string }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ fee_amount_cents }),
  });
}
