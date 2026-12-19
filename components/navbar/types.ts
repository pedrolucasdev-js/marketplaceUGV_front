import type { ComponentType } from 'react';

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
  categories?: CategoryItem[];
  onSelectCategory?: (categorySlug: string) => void;
  onCartItemRemoved?: () => void;
  hideSubnav?: boolean;
}
