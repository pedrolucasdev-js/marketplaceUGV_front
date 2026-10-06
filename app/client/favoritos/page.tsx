'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  ShoppingCart,
  Receipt,
  Search,
  ArrowLeft,
  Trash2,
  Check,
  X,
  Loader2,
  ExternalLink,
  ShieldAlert,
  Boxes,
  Plus,
  LogOut,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { Product, getProducts, resolveFileUrl } from '@/lib/api';
import {
  RobuxIcon,
  RobloxVerifiedBadge,
  RobloxAvatarPlaceholder,
  CartItem,
} from '../produtos_view/page';

export default function FavoritosPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const [products, setProducts] = useState<Product[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Carrinho
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Carrega IDs dos favoritos
  const loadFavorites = useCallback(() => {
    try {
      const saved = localStorage.getItem('ugc_favorites_ids');
      if (saved) {
        setFavoriteIds(JSON.parse(saved));
      } else {
        setFavoriteIds([]);
      }
    } catch {
      setFavoriteIds([]);
    }
  }, []);

  // Busca produtos do banco
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getProducts({ limit: 100 });
      setProducts(res.data.products || []);
    } catch {
      // fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
    loadProducts();
  }, [loadFavorites, loadProducts]);

  // Itens favoritados
  const favoriteProducts = useMemo(() => {
    return products.filter((p) => favoriteIds.includes(p.item_id));
  }, [products, favoriteIds]);

  // Filtragem por busca
  const filteredFavorites = useMemo(() => {
    if (!search.trim()) return favoriteProducts;
    const term = search.toLowerCase();
    return favoriteProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term))
    );
  }, [favoriteProducts, search]);

  // Remover dos favoritos
  const removeFavorite = (productId: number) => {
    const updated = favoriteIds.filter((id) => id !== productId);
    setFavoriteIds(updated);
    localStorage.setItem('ugc_favorites_ids', JSON.stringify(updated));
    showToast('Item removido dos favoritos.');
  };

  // Carrinho
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.item_id === product.item_id);
      if (existing) {
        return prev.map((item) =>
          item.product.item_id === product.item_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`"${product.title}" adicionado ao carrinho!`);
    setIsCartOpen(true);
  };

  const totalCartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const totalCartPrice = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.product.price) * item.quantity, 0),
    [cart]
  );

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-[#191919] text-white text-xs font-semibold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Header Estilo Mercado Roblox */}
      <header className="w-full bg-white border-b border-zinc-200 sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/client/home"
              className="text-2xl sm:text-3xl font-extrabold text-[#191919] tracking-tight hover:opacity-80 transition-opacity"
            >
              Mercado
            </Link>
            <span className="text-zinc-300 font-light hidden sm:inline">|</span>
            <div className="flex items-center gap-2 text-red-500 font-bold text-sm sm:text-base">
              <Heart className="w-4 h-4 fill-red-500" />
              <span>Meus Favoritos ({favoriteProducts.length})</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xl">
            {/* Input de Busca nos Favoritos */}
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar favoritos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-8 bg-[#f2f4f5] hover:bg-[#e8eaed] focus:bg-white text-xs text-[#191919] placeholder:text-zinc-500 rounded-lg border border-transparent focus:border-zinc-300 focus:outline-none"
              />
            </div>

            {/* Meus Pedidos */}
            <Link
              href="/client/pedidos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors"
              title="Meus Pedidos"
            >
              <Receipt className="w-5 h-5" />
            </Link>

            {/* Carrinho */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              title="Abrir Carrinho"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#00a2ff] text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in">
                  {totalCartCount}
                </span>
              )}
            </button>

            {/* Painel se for criador */}
            {isCreatorOrAdmin && (
              <Link
                href="/admin/dashboard"
                className="hidden md:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                <span>Painel</span>
              </Link>
            )}

            {/* Perfil */}
            {isAuthenticated && user && (
              <Link
                href="/client/perfil"
                className="w-8 h-8 rounded-full bg-zinc-200 text-zinc-700 font-bold text-xs flex items-center justify-center overflow-hidden border border-zinc-300"
                title="Meu Perfil"
              >
                {user.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <span>{user.username[0]?.toUpperCase()}</span>
                )}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-8 py-6 flex-1 flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-zinc-100 mb-6">
          <div className="flex items-center gap-2">
            <Link
              href="/client/home"
              className="text-xs text-zinc-500 hover:text-zinc-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Catálogo do Mercado</span>
            </Link>
          </div>
          <span className="text-xs text-zinc-500">
            {filteredFavorites.length} item(ns) salvo(s)
          </span>
        </div>

        {isLoading ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-zinc-500 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-[#00a2ff]" />
            <span className="text-xs font-medium">Carregando itens favoritos...</span>
          </div>
        ) : filteredFavorites.length === 0 ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-red-50 text-red-400 flex items-center justify-center shadow-inner">
              <Heart className="w-10 h-10 fill-red-400/20" />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-[#191919]">
                Sua lista de favoritos está vazia
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Você ainda não salvou nenhum item. Explore o catálogo de itens UGC do Mercado e
                clique no ícone de coração ❤️ para guardá-los aqui.
              </p>
            </div>
            <Link
              href="/client/home"
              className="h-10 px-6 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center gap-2"
            >
              <span>Explorar Mercado de Produtos</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-6">
            {filteredFavorites.map((product) => {
              const creatorName =
                product.creator?.username ||
                (user && product.creator_id === user.user_id ? user.username : 'Criador UGC');

              return (
                <div key={product.item_id} className="group flex flex-col">
                  {/* Card Quadrado Estilo Roblox */}
                  <div className="relative aspect-square w-full rounded-2xl bg-[#f2f4f5] overflow-hidden flex items-center justify-center p-2.5 transition-colors group-hover:bg-[#e8eaed]">
                    {/* Botão de Remover dos Favoritos */}
                    <button
                      onClick={() => removeFavorite(product.item_id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center shadow-xs transition-all z-10 hover:scale-105 cursor-pointer"
                      title="Remover dos favoritos"
                    >
                      <Heart className="w-3.5 h-3.5 fill-white" />
                    </button>

                    {/* Botão de Adicionar ao Carrinho */}
                    <button
                      onClick={() => addToCart(product)}
                      className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-[#00a2ff] text-white flex items-center justify-center shadow-sm transition-all z-10 opacity-90 hover:opacity-100 hover:scale-105 cursor-pointer"
                      title="Adicionar ao carrinho"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>

                    {product.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveFileUrl(product.thumbnail_url)}
                        alt={product.title}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200 drop-shadow-sm"
                      />
                    ) : (
                      <RobloxAvatarPlaceholder />
                    )}
                  </div>

                  {/* Informações do Item */}
                  <div className="pt-2 flex flex-col space-y-0.5">
                    <h3
                      className="text-xs font-semibold text-[#191919] leading-tight line-clamp-1 group-hover:text-[#00a2ff] transition-colors"
                      title={product.title}
                    >
                      {product.title}
                    </h3>
                    <div className="flex items-center gap-1 text-[11px] text-[#656668] truncate">
                      <span>De</span>
                      <span className="font-medium text-[#393b3d] truncate">{creatorName}</span>
                      <RobloxVerifiedBadge />
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      <div className="flex items-center gap-1 text-xs font-bold text-[#191919]">
                        <RobuxIcon className="w-3.5 h-3.5 text-[#191919]" />
                        <span>{Number(product.price).toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Drawer do Carrinho */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col text-[#191919] animate-in slide-in-from-right duration-200">
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#00a2ff]" />
                <h3 className="font-bold text-base text-[#191919]">
                  Carrinho de Compras ({totalCartCount})
                </h3>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
                  <p className="text-xs">Seu carrinho está vazio.</p>
                </div>
              ) : (
                cart.map(({ product, quantity }) => (
                  <div
                    key={product.item_id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[#f8f9fa] border border-zinc-200"
                  >
                    <div className="w-12 h-12 rounded-lg bg-[#f2f4f5] overflow-hidden shrink-0 flex items-center justify-center p-1">
                      {product.thumbnail_url && product.thumbnail_url.startsWith('http') ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.thumbnail_url}
                          alt={product.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <RobloxAvatarPlaceholder />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-xs text-[#191919] truncate">
                        {product.title}
                      </h4>
                      <div className="flex items-center gap-1 text-xs font-bold text-[#191919] mt-0.5">
                        <RobuxIcon className="w-3.5 h-3.5" />
                        <span>{(Number(product.price) * quantity).toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 border-t border-zinc-200 bg-[#f8f9fa] space-y-3">
                <div className="flex items-center justify-between text-sm font-black text-[#191919]">
                  <span>Total:</span>
                  <div className="flex items-center gap-1.5">
                    <RobuxIcon className="w-4 h-4" />
                    <span>{totalCartPrice.toLocaleString('pt-BR')} Robux</span>
                  </div>
                </div>
                <Link
                  href="/client/carrinho"
                  className="w-full h-10 rounded-lg bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <span>Ir para o Checkout</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
