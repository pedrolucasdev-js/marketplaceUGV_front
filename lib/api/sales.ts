/** Vendas, notificações e analytics do vendedor. */
import type { Notification, OrderItem } from './checkout';
import { request } from './client';

/**
 * Consulta o histórico de vendas de produtos do criador autenticado
 */

export async function getSellerSales(): Promise<{ success: boolean; data: OrderItem[] }> {
  return request<{ success: boolean; data: OrderItem[] }>('/api/orders/sales', {
    method: 'GET',
  });
}

/**
 * Consulta as notificações de vendas do criador autenticado
 */
export async function getNotifications(): Promise<{ success: boolean; data: Notification[] }> {
  return request<{ success: boolean; data: Notification[] }>('/api/notifications', {
    method: 'GET',
  });
}

/**
 * Marca uma notificação como lida
 */
export async function markNotificationAsRead(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/api/notifications/${id}/read`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
}

/**
 * Marca todas as notificações como lidas
 */
export async function markAllNotificationsAsRead(): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/api/notifications/read-all', {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
}

export interface SellerAnalytics {
  totalOrders: number;
  totalItems: number;
  totalRevenue: number;
  totalPlatformFee?: number;
  totalNetRevenue?: number;
  platformFeeRate?: number;
  totalRobux?: number;
  averageTicket: number;
  bestSellers: Array<{
    productId: number;
    title: string;
    thumbnailUrl?: string | null;
    assetType: string;
    price: number;
    totalQuantity: number;
    totalRevenue: number;
    totalRobux?: number;
    orderCount: number;
    percentage: number;
  }>;
  salesByDate: Array<{
    date: string;
    revenue: number;
    robux?: number;
    orders: number;
    items: number;
  }>;
  salesByCategory: Array<{
    category: string;
    count: number;
    revenue: number;
  }>;
  recentSales: OrderItem[];
}

/**
 * Retorna as estatísticas consolidadas de vendas, gráficos de receita e produtos mais vendidos
 */
export async function getSellerAnalytics(): Promise<{ success: boolean; data: SellerAnalytics }> {
  return request<{ success: boolean; data: SellerAnalytics }>('/api/orders/seller-analytics', {
    method: 'GET',
  });
}
