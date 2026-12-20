/** Solicitações de parceria. */
import { request } from './client';

export type PartnerType = 'creator' | 'brand' | 'agency' | 'other';
export type PartnershipStatus = 'new' | 'contacting' | 'approved' | 'rejected';

export interface PartnershipRequest {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  partner_type: PartnerType;
  link: string | null;
  status: PartnershipStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export async function getPartnershipRequests(): Promise<PartnershipRequest[]> {
  const response = await request<{ data: PartnershipRequest[] }>('/api/partnerships');
  return response.data;
}

export async function updatePartnershipRequest(
  id: number,
  data: { status?: PartnershipStatus; admin_notes?: string | null },
): Promise<PartnershipRequest> {
  const response = await request<{ data: PartnershipRequest }>(`/api/partnerships/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return response.data;
}

export async function deletePartnershipRequest(id: number): Promise<void> {
  const response = await request<{ success: boolean }>(`/api/partnerships/${id}`, { method: 'DELETE' });
  if (!response?.success) throw new Error('O servidor não confirmou a exclusão da proposta.');
}

export async function submitPartnershipRequest(data: {
  name: string;
  email: string;
  phone?: string;
  message: string;
  partner_type?: PartnerType;
  link?: string;
}): Promise<void> {
  const response = await request<{ success: boolean }>('/api/partnerships', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!response?.success) throw new Error('O servidor não confirmou o envio da proposta.');
}
