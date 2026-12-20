/** Hero page da loja. */
import { request } from './client';

/* =========================================================================
 * MÓDULO HERO PAGE DA LOJA (Tabela store_hero)
 * ========================================================================= */

export type HeroLayoutMode = 'side_image' | 'banner_background';
export type HeroTextAlign = 'left' | 'center' | 'right';

export interface HeroSlideItem {
  showText?: boolean;
  tag?: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  buttonLink?: string;
  secondaryText?: string;
  secondaryLink?: string;
  image?: string;
  banner?: string;
  badge?: string;
  layoutMode?: HeroLayoutMode;
  textAlign?: HeroTextAlign;
  overlayOpacity?: number;
}

export interface StoreHero {
  id: number;
  title: string;
  subtitle?: string | null;
  tag?: string | null;
  badge?: string | null;
  button_text?: string | null;
  button_link?: string | null;
  secondary_text?: string | null;
  secondary_link?: string | null;
  layout_mode: HeroLayoutMode;
  banner_url?: string | null;
  image_url?: string | null;
  text_align: HeroTextAlign;
  overlay_opacity: number;
  is_active: boolean;
  slides_json?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateStoreHeroPayload {
  title?: string;
  subtitle?: string | null;
  tag?: string | null;
  badge?: string | null;
  button_text?: string | null;
  button_link?: string | null;
  secondary_text?: string | null;
  secondary_link?: string | null;
  layout_mode?: HeroLayoutMode;
  banner_url?: string | null;
  image_url?: string | null;
  text_align?: HeroTextAlign;
  overlay_opacity?: number;
  is_active?: boolean;
  slides_json?: string | null;
}

/**
 * Puxa as configurações atuais da Hero Page (público / cliente)
 */
export async function getStoreHero(): Promise<{ success: boolean; data: StoreHero }> {
  return request<{ success: boolean; data: StoreHero }>('/api/hero', {
    method: 'GET',
  });
}

/**
 * Salva as alterações completas da Hero Page (apenas Master / Admin)
 */
export async function updateStoreHero(
  payload: UpdateStoreHeroPayload
): Promise<{ success: boolean; data: StoreHero; message: string }> {
  return request<{ success: boolean; data: StoreHero; message: string }>('/api/hero/admin', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
