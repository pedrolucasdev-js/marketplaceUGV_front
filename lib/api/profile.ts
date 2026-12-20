/** Perfil de usuário/vendedor e avaliações. */
import { request } from './client';
import type { Product } from './products';
import type { User } from './session';

/**
 * Consulta os dados do perfil do usuário/vendedor
 */
export async function getProfile(userId?: number): Promise<{ success: boolean; data: User }> {
  const url = userId ? `/api/auth/profile/${userId}` : '/api/auth/me';
  return request<{ success: boolean; data: User }>(url, { method: 'GET' });
}

/**
 * Atualiza os dados cadastrais e de vendedor do usuário autenticado
 */
export async function updateProfile(
  data: Partial<User>
): Promise<{ success: boolean; data: User; message: string }> {
  return request<{ success: boolean; data: User; message: string }>('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export interface Review {
  review_id: number;
  seller_id: number;
  buyer_id: number;
  product_id?: number | null;
  rating: number;
  comment?: string | null;
  created_at: string;
  updated_at: string;
  buyer?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
  } | null;
  product?: {
    item_id: number;
    title: string;
    thumbnail_url?: string | null;
  } | null;
}

export interface SellerProfileData {
  seller: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    banner_url?: string | null;
    bio?: string | null;
    role: string;
    status: string;
    roblox_user_id?: string | null;
    roblox_profile_url?: string | null;
    created_at: string;
  };
  products: Product[];
  stats: {
    total_products: number;
    total_sales: number;
    average_rating: number;
    total_reviews: number;
  };
  reviews: Review[];
}

/**
 * Consulta o perfil público completo do vendedor, incluindo produtos anunciados e avaliações
 */
export async function getSellerProfile(
  sellerId: string | number
): Promise<{ success: boolean; data: SellerProfileData }> {
  return request<{ success: boolean; data: SellerProfileData }>(`/api/auth/seller/${sellerId}`, {
    method: 'GET',
  });
}

export interface ClientChatInfo {
  user_id: number;
  username: string;
  /** Visível apenas para o master. */
  email?: string;
  avatar_url?: string | null;
  role: string;
  status: string;
  bio?: string | null;
  created_at: string;
  stats: {
    orders_count: number;
    total_spent: number;
    custom_orders_count: number;
  };
}

/**
 * Consulta informações e histórico de compras do cliente ativo no chat
 */
export async function getClientChatInfo(
  clientId: number
): Promise<{ success: boolean; data: ClientChatInfo }> {
  return request<{ success: boolean; data: ClientChatInfo }>(`/api/chat/client-info/${clientId}`, {
    method: 'GET',
  });
}

/**
 * Envia uma avaliação de comprador para o vendedor
 */
export async function createSellerReview(
  sellerId: string | number,
  payload: { rating: number; comment?: string; product_id?: number }
): Promise<{ success: boolean; message: string; data: Review }> {
  return request<{ success: boolean; message: string; data: Review }>(`/api/auth/seller/${sellerId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
