/** Seguir vendedor (com aprovação) — libera o chat. */
import { request } from './client';

/* =========================================================================
 * SEGUIR VENDEDOR (com aprovação) — libera o chat
 * ========================================================================= */

export type FollowStatus = 'none' | 'pending' | 'accepted' | 'rejected' | 'unavailable';

export interface FollowState {
  status: FollowStatus;
  requested_at: string | null;
  /** Cliente recusado: data a partir da qual pode pedir de novo. */
  retry_at: string | null;
  can_message: boolean;
  followers_count: number;
}

export function getFollowStatus(sellerId: number) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/status/${sellerId}`, { method: 'GET' });
}

export function requestFollowSeller(sellerId: number, message?: string) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/${sellerId}`, {
    method: 'POST',
    body: JSON.stringify({ message: message?.trim() || undefined }),
  });
}

export function unfollowSeller(sellerId: number) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/${sellerId}`, { method: 'DELETE' });
}

export interface PublicFollower {
  user_id: number;
  username: string;
  avatar_url: string | null;
  is_seller: boolean;
  following_since: string;
}

export interface PublicFollowersPage {
  total: number;
  page: number;
  page_size: number;
  followers: PublicFollower[];
}

/** Seguidores aprovados exibidos no perfil público do vendedor. */
export function getSellerPublicFollowers(sellerId: number, page = 1) {
  return request<{ success: boolean; data: PublicFollowersPage }>(
    `/api/follows/sellers/${sellerId}/followers?page=${page}`,
    { method: 'GET' }
  );
}

export type FollowerListStatus = 'pending' | 'accepted' | 'rejected' | 'blocked';
export type FollowerAction = 'accept' | 'reject' | 'block' | 'unblock' | 'remove';

export interface FollowerEntry {
  follow_id: number;
  status: FollowerListStatus;
  message: string | null;
  requested_at: string;
  responded_at: string | null;
  follower: {
    user_id: number;
    username: string;
    avatar_url: string | null;
    member_since: string;
    account_status: string;
    purchases_from_you: number;
  };
}

export function getFollowers(status: FollowerListStatus) {
  return request<{ success: boolean; data: FollowerEntry[] }>(`/api/follows/followers?status=${status}`, {
    method: 'GET',
  });
}

export function getPendingFollowersCount() {
  return request<{ success: boolean; data: { pending: number } }>('/api/follows/followers/pending-count', {
    method: 'GET',
  });
}

export function respondToFollower(followerId: number, action: FollowerAction) {
  return request<{ success: boolean; data: { status: string } }>(`/api/follows/followers/${followerId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
}
