import type { ComponentType } from 'react';

/**
 * Representa um produto simplificado dentro do carrinho
 */
export interface CartItemProduct {
  item_id: number;
  title: string;
  price: number | string;
  thumbnail_url?: string | null;
  image_front_url?: string | null;
  asset_type?: string | null;
}

/**
 * Item com quantidade presente no carrinho da barra de navegação
 */
export interface NavCartItem {
  product: CartItemProduct;
  quantity: number;
}

/**
 * Configuração de categoria da sub-barra de navegação
 */
export interface CategoryItem {
  slug: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

/**
 * Propriedades aceitas pela EcommerceNavbar
 */
export interface EcommerceNavbarProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSearchSubmit?: () => void;
  selectedCategory?: string;
  onSelectCategory?: (categorySlug: string) => void;
  cartItemsCount?: number;
  cartItems?: NavCartItem[];
  onRemoveFromCart?: (itemId: number) => void;
  hideSubnav?: boolean;
}
