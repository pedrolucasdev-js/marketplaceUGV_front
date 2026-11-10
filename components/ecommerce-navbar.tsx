'use client';

/**
 * Re-export para compatibilidade retroativa.
 * O código foi modularizado no diretório `@/components/navbar/`.
 */
export {
  EcommerceNavbar,
  NavbarTopBar,
  NavbarBrand,
  NavbarSearch,
  NavbarCartDropdown,
  NavbarUserMenu,
  NavbarSubnav,
  CATEGORIES_LIST,
  TOP_BAR_ANNOUNCEMENT,
} from './navbar';

export type {
  CartItemProduct,
  NavCartItem,
  CategoryItem,
  EcommerceNavbarProps,
} from './navbar';
