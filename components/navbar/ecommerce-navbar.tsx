'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package } from 'lucide-react';
import { NavbarTopBar } from './navbar-top-bar';
import { NavbarBrand } from './navbar-brand';
import { NavbarSearch } from './navbar-search';
import { NavbarCartDropdown } from './navbar-cart-dropdown';
import { NavbarUserMenu } from './navbar-user-menu';
import { NavbarSubnav } from './navbar-subnav';
import type { EcommerceNavbarProps, NavCartItem } from './types';

export function EcommerceNavbar({
  searchQuery = '',
  onSearchChange,
  onSearchSubmit,
  selectedCategory = 'all',
  onSelectCategory,
  cartItemsCount,
  cartItems: propCartItems,
  onRemoveFromCart,
  hideSubnav = false,
}: EcommerceNavbarProps) {
  const router = useRouter();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);

  // Ajusta estado da busca durante renderização caso a prop externa mude (padrão oficial React 19)
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setLocalSearch(searchQuery);
  }

  // Inicializa o carrinho local diretamente com os dados salvos em localStorage
  const [localCart, setLocalCart] = useState<NavCartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const savedCart = JSON.parse(localStorage.getItem('ugc_user_cart') || '[]');
      return Array.isArray(savedCart) ? savedCart : [];
    } catch {
      return [];
    }
  });

  // Ouve eventos externos de atualização do carrinho (outras abas ou componentes)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorageChange = () => {
      try {
        const savedCart = JSON.parse(localStorage.getItem('ugc_user_cart') || '[]');
        if (Array.isArray(savedCart)) {
          setLocalCart(savedCart);
        }
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('ugc_cart_updated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('ugc_cart_updated', handleStorageChange);
    };
  }, []);


  const handleSearchChange = (val: string) => {
    setLocalSearch(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit();
    } else {
      router.push(`/client/produtos_view?search=${encodeURIComponent(localSearch)}`);
    }
  };

  const handleCategoryClick = (slug: string) => {
    if (onSelectCategory) {
      onSelectCategory(slug);
    } else {
      router.push(`/client/produtos_view?category=${slug}`);
    }
  };

  const currentCart = propCartItems || localCart;
  const currentCount = cartItemsCount !== undefined ? cartItemsCount : currentCart.length;

  return (
    <header className="w-full sticky top-0 z-50 transition-colors duration-200">
      {/* 1. Barra Superior de Anúncios e Configurações */}
      <NavbarTopBar />

      {/* 2. Barra Principal do Marketplace */}
      <div className="w-full bg-white/95 dark:bg-[#0b0d13]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1c1f2a] text-slate-900 dark:text-white px-3 sm:px-6 py-2.5 transition-colors shadow-xs">
        <div className="max-w-[1580px] mx-auto flex items-center justify-between gap-3 sm:gap-6">
          {/* Logo Oficial */}
          <NavbarBrand />

          {/* Campo de Busca Central (Desktop / Tablet) */}
          <div className="flex-1 max-w-2xl mx-2 hidden md:block">
            <NavbarSearch
              value={localSearch}
              onChange={handleSearchChange}
              onSubmit={handleSearchSubmit}
            />
          </div>

          {/* Ações Rápidas à Direita */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/client/pedidos"
              className="p-2 rounded-xl text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#141620] transition-colors hidden sm:block"
              title="Histórico de Pedidos e Compras"
            >
              <Package className="w-4 h-4" />
            </Link>

            {/* Dropdown Mini-Gaveta do Carrinho */}
            <NavbarCartDropdown
              items={currentCart}
              count={currentCount}
              onRemoveItem={onRemoveFromCart}
            />

            {/* Menu do Usuário / Autenticação */}
            <NavbarUserMenu />
          </div>
        </div>
      </div>

      {/* 3. Sub-Navegação Horizontal de Categorias Rápidas */}
      {!hideSubnav && (
        <NavbarSubnav
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategoryClick}
        />
      )}
    </header>
  );
}
