'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShoppingCart,
  Check,
  Copy,
  Plus,
  Edit3,
  X,
  Loader2,
  ChevronDown,
  Layers,
  LogOut,
  User,
  ShieldAlert,
  Sparkles,
  ExternalLink,
  Trash2,
  Heart,
  Receipt,
  Boxes,
  FileCode2,
  Download,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  ProductStatus,
  getProducts,
  createProduct,
  updateProduct,
  resolveFileUrl,
  getDownload3DUrl,
  CreateProductPayload,
  UpdateProductPayload,
  checkoutOrder,
} from '@/lib/api';
import {
  Filtro,
  RobloxFilterState,
} from '@/components/filtro';

// Ícone oficial estilizado do Robux (Hexágono inclinado com miolo)
export function RobuxIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18.89 4.11L19.89 5.84L15.78 20.89L3.11 17.89L2.11 16.16L6.22 1.11L18.89 4.11ZM13.89 9.89L10.11 9L9.22 12.11L13 13L13.89 9.89Z"
      />
    </svg>
  );
}

// Selo de verificação azul oficial do Roblox
export function RobloxVerifiedBadge({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="#00a2ff"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </svg>
  );
}

// Silhueta 3D do boneco Roblox para itens sem imagem
export function RobloxAvatarPlaceholder() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center opacity-70">
      <svg
        viewBox="0 0 100 120"
        fill="#9da3a6"
        className="w-24 h-28 object-contain drop-shadow-sm"
      >
        {/* Cabeça */}
        <rect x="36" y="8" width="28" height="24" rx="4" />
        {/* Tronco */}
        <rect x="28" y="36" width="44" height="42" rx="3" />
        {/* Braço Esquerdo */}
        <rect x="10" y="36" width="14" height="40" rx="3" />
        {/* Braço Direito */}
        <rect x="76" y="36" width="14" height="40" rx="3" />
        {/* Perna Esquerda */}
        <rect x="29" y="82" width="20" height="34" rx="3" />
        {/* Perna Direita */}
        <rect x="51" y="82" width="20" height="34" rx="3" />
      </svg>
    </div>
  );
}

export interface CartItem {
  product: Product;
  quantity: number;
}

const INITIAL_ROBLOX_FILTERS: RobloxFilterState = {
  category: 'all',
  creatorFilter: 'all',
  priceRange: 'any',
  sortBy: 'relevance',
  saleType: 'all',
  availability: 'all',
  selectedTag: null,
};

export default function ProdutosViewPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  // Estados dos produtos (100% vindos do banco de dados)
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Estados de filtros
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filters, setFilters] = useState<RobloxFilterState>(INITIAL_ROBLOX_FILTERS);

  // Carrinho de Compras Interativo
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Favoritos
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    try {
      const savedFavs = localStorage.getItem('ugc_favorites_ids');
      if (savedFavs) {
        setFavorites(JSON.parse(savedFavs));
      }
    } catch {}
  }, []);

  const toggleFavorite = (e: React.MouseEvent, productId: number) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const isFav = prev.includes(productId);
      const updated = isFav ? prev.filter((id) => id !== productId) : [...prev, productId];
      localStorage.setItem('ugc_favorites_ids', JSON.stringify(updated));
      showToast(isFav ? 'Item removido dos favoritos.' : 'Item salvo nos favoritos ❤️');
      return updated;
    });
  };

  // Estados de Modais
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [activeDetailAngle, setActiveDetailAngle] = useState<'front' | 'back' | 'left' | 'right'>('front');

  const detailAngleImages = useMemo(() => {
    if (!selectedProduct) return { front: null, back: null, left: null, right: null };
    return {
      front: selectedProduct.image_front_url || selectedProduct.thumbnail_url || null,
      back: selectedProduct.image_back_url || null,
      left: selectedProduct.image_left_url || null,
      right: selectedProduct.image_right_url || null,
    };
  }, [selectedProduct]);

  const currentDetailImage =
    detailAngleImages[activeDetailAngle] ||
    detailAngleImages.front ||
    selectedProduct?.thumbnail_url ||
    null;

  // Permissão de criador / admin
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Copiar Asset ID
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = (idText: string) => {
    navigator.clipboard.writeText(idText);
    setCopiedId(idText);
    showToast(`Asset ID ${idText} copiado!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Funções do Carrinho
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

  const removeFromCart = (itemId: number) => {
    setCart((prev) => prev.filter((item) => item.product.item_id !== itemId));
  };

  const updateQuantity = (itemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.item_id === itemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const totalCartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const totalCartPrice = useMemo(
    () => cart.reduce((acc, item) => acc + Number(item.product.price) * item.quantity, 0),
    [cart]
  );

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!isAuthenticated) {
      showToast('Faça login para concluir sua compra e registrar o pedido no banco!');
      router.push('/auth/login');
      return;
    }

    setIsCheckingOut(true);
    try {
      const itemsPayload = cart.map((i) => ({
        product_id: i.product.item_id,
        quantity: i.quantity,
      }));

      const res = await checkoutOrder(itemsPayload);
      const createdOrder = res.data;

      // Mantém sincronizado para fallback
      try {
        const currentOrders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
        localStorage.setItem(
          'ugc_user_orders',
          JSON.stringify([createdOrder, ...currentOrders])
        );
      } catch {}

      setCart([]);
      setIsCartOpen(false);
      showToast(`🎉 Compra realizada com sucesso! Pedido #${createdOrder.order_id} gerado no banco de dados.`);
      router.push('/client/pedidos');
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(error.message || 'Erro ao processar compra.');
    } finally {
      setIsCheckingOut(false);
    }
  };

  /**
   * Puxa estritamente os produtos reais do banco de dados
   */
  const fetchDbProducts = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);

    try {
      const params: Parameters<typeof getProducts>[0] = {
        limit: 100,
      };

      // Se o usuário logado for criador e marcar para ver apenas os seus
      if (filters.creatorFilter === 'mine' && user?.user_id) {
        params.creator_id = user.user_id;
      }

      if (filters.category !== 'all') {
        params.asset_type = filters.category;
      }

      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const res = await getProducts(params);
      setProducts(res.data.products || []);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setApiError(
        error.message ||
          'Erro ao consultar banco de dados Fastify. Verifique se o backend está ativo.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [filters.creatorFilter, filters.category, searchQuery, user]);

  useEffect(() => {
    fetchDbProducts();
  }, [fetchDbProducts]);

  /**
   * Filtragem e ordenação no cliente
   */
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filtro por Tag selecionada
    if (filters.selectedTag) {
      const tagLower = filters.selectedTag.toLowerCase();
      result = result.filter((p) => {
        const titleMatch = p.title.toLowerCase().includes(tagLower);
        const descMatch = p.description?.toLowerCase().includes(tagLower);
        const typeMatch = p.asset_type.toLowerCase().includes(tagLower);
        const tagsMatch =
          Array.isArray(p.tags) &&
          p.tags.some((t) => String(t).toLowerCase().includes(tagLower));
        return titleMatch || descMatch || typeMatch || tagsMatch;
      });
    }

    // Filtro por faixa de preço
    if (filters.priceRange === 'free') {
      result = result.filter((p) => Number(p.price) === 0);
    } else if (filters.priceRange === 'under_25') {
      result = result.filter((p) => Number(p.price) <= 25);
    } else if (filters.priceRange === '25_100') {
      result = result.filter(
        (p) => Number(p.price) >= 25 && Number(p.price) <= 100
      );
    } else if (filters.priceRange === 'above_100') {
      result = result.filter((p) => Number(p.price) > 100);
    }

    // Ordenação
    result.sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return Number(a.price) - Number(b.price);
        case 'price_desc':
          return Number(b.price) - Number(a.price);
        case 'newest':
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        default:
          return 0; // relevance / natural do banco
      }
    });

    return result;
  }, [products, filters.selectedTag, filters.priceRange, filters.sortBy]);

  return (
    <div className="min-h-screen bg-white text-[#191919] flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20">
      {/* Toast Notification Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-[#191919] text-white text-xs font-semibold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* =========================================================================
       * 1. BARRA SUPERIOR ROBLOX MERCADO (Header Exato da Foto)
       * ========================================================================= */}
      <header className="w-full bg-white border-b border-zinc-200 sticky top-0 z-40 px-4 sm:px-8 py-3">
        <div className="max-w-[1500px] mx-auto flex items-center justify-between gap-4">
          {/* Título Mercado no topo esquerdo */}
          <div className="flex items-center gap-4 shrink-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#191919] tracking-tight">
              Mercado
            </h1>
          </div>

          {/* Lado Direito: Pesquisa, Seletor de Categoria, Favoritos, Pedidos, Carrinho e Perfil */}
          <div className="flex items-center gap-2.5 flex-1 justify-end max-w-3xl">
            {/* Input de Pesquisa com Ícone de Lupa */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Pesquisar catálogo Roblox..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-8 bg-[#f2f4f5] hover:bg-[#e8eaed] focus:bg-white text-xs sm:text-sm text-[#191919] placeholder:text-zinc-500 rounded-lg border border-transparent focus:border-zinc-300 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Dropdown "All" ao lado da busca */}
            <div className="relative hidden sm:block">
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    category: e.target.value as AssetType | 'all',
                  })
                }
                className="h-9 pl-3 pr-7 bg-white border border-zinc-300 rounded-lg text-xs font-medium text-[#191919] appearance-none cursor-pointer hover:border-zinc-400 focus:outline-none"
              >
                <option value="all">Todas</option>
                <option value="hat">Chapéus</option>
                <option value="shirt">Camisas</option>
                <option value="pants">Calças</option>
                <option value="accessory">Acessórios</option>
                <option value="gear">Equipamentos</option>
                <option value="other">Outros</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Favoritos com Contador */}
            <Link
              href="/client/favoritos"
              className="relative p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              title="Meus Favoritos"
            >
              <Heart className={`w-5 h-5 ${favorites.length > 0 ? 'text-red-500 fill-red-500/20' : ''}`} />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in">
                  {favorites.length}
                </span>
              )}
            </Link>

            {/* Meus Pedidos */}
            <Link
              href="/client/pedidos"
              className="p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              title="Meus Pedidos"
            >
              <Receipt className="w-5 h-5" />
            </Link>

            {/* Carrinho de Compras Interativo com Contador */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-lg text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              title="Abrir Carrinho de Compras"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#00a2ff] text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in">
                  {totalCartCount}
                </span>
              )}
            </button>

            {/* Atalhos para o Criador / Admin */}
            {isCreatorOrAdmin && (
              <div className="flex items-center gap-1.5 pl-1">
                <Link
                  href="/admin/dashboard"
                  className="hidden lg:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors cursor-pointer"
                  title="Acessar Painel Criador"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Painel</span>
                </Link>

                <Link
                  href="/admin/estoque"
                  className="hidden xl:flex h-9 px-3 rounded-lg border border-zinc-300 hover:border-zinc-400 bg-white text-zinc-800 text-xs font-bold items-center gap-1.5 transition-colors cursor-pointer"
                  title="Abrir Tela de Estoque"
                >
                  <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Estoque</span>
                </Link>

                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="h-9 px-3.5 rounded-lg bg-[#191919] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors shrink-0 cursor-pointer"
                  title="Cadastrar novo produto no catálogo"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Cadastrar</span>
                </button>
              </div>
            )}

            {/* Usuário / Meu Perfil */}
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-zinc-200">
                <Link
                  href="/client/perfil"
                  className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-zinc-100 transition-colors"
                  title="Acessar Meu Perfil"
                >
                  <div className="w-8 h-8 rounded-full bg-zinc-200 text-zinc-700 font-bold text-xs flex items-center justify-center cursor-pointer overflow-hidden border border-zinc-300">
                    {user.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatar_url}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{user.username[0]?.toUpperCase()}</span>
                    )}
                  </div>
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                  title="Sair"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="h-9 px-3.5 rounded-lg border border-zinc-300 hover:border-zinc-400 text-xs font-semibold text-zinc-700 flex items-center transition-colors"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* =========================================================================
       * 2. CORPO DO MERCADO: FILTROS ROBLOX + CARROSSEL DE CATEGORIAS
       * ========================================================================= */}
      <main className="max-w-[1500px] w-full mx-auto px-4 sm:px-8 py-3 flex-1 flex flex-col">
        {/* Componente de Filtro e Carrossel de Categorias Exato da Imagem */}
        <Filtro
          filters={filters}
          onChange={(newFilters) => setFilters(newFilters)}
          isCreator={isCreatorOrAdmin}
          totalItems={filteredProducts.length}
        />

        {/* Alerta se o backend Fastify estiver offline */}
        {apiError && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center justify-between">
            <span>{apiError}</span>
            <button
              onClick={fetchDbProducts}
              className="px-2.5 py-1 rounded bg-amber-200 font-bold hover:bg-amber-300 cursor-pointer"
            >
              Reconectar
            </button>
          </div>
        )}

        {/* =========================================================================
         * 3. GRADE DE PRODUTOS ESTILO ROBLOX MERCADO (Cards Quadrados com fundo cinza)
         * ========================================================================= */}
        {isLoading ? (
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-zinc-500 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-[#00a2ff]" />
            <span className="text-xs font-medium">Carregando Mercado...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          /* Estado Vazio Limpo */
          <div className="flex-1 min-h-[400px] flex flex-col items-center justify-center text-center p-8 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#f2f4f5] flex items-center justify-center text-zinc-400">
              <Layers className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#191919]">
                Nenhum item encontrado no Mercado
              </h3>
              <p className="text-xs text-zinc-500 max-w-sm">
                {products.length === 0
                  ? isCreatorOrAdmin
                    ? 'O banco de dados não possui produtos ainda. Clique em "Cadastrar Produto" no topo para inserir o seu item.'
                    : 'Ainda não há produtos disponíveis no catálogo do banco.'
                  : 'Nenhum produto corresponde aos filtros selecionados.'}
              </p>
            </div>

            {isCreatorOrAdmin && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-2 h-9 px-4 rounded-lg bg-[#00a2ff] text-white text-xs font-bold hover:bg-[#008fe6] transition-colors cursor-pointer"
              >
                Cadastrar Meu Primeiro Item
              </button>
            )}
          </div>
        ) : (
          /* Grade Exata da Foto: Colunas responsivas, Cards Quadrados cinzas */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-6 pt-2 pb-12">
            {filteredProducts.map((product) => {
              // Obtém o nome real do usuário da tabela users, sem exibir ID
              const creatorName =
                product.creator?.username ||
                (user && product.creator_id === user.user_id
                  ? user.username
                  : 'Criador UGC');

              return (
                <div
                  key={product.item_id}
                  onClick={() => {
                    setSelectedProduct(product);
                    setActiveDetailAngle('front');
                    setIsDetailModalOpen(true);
                  }}
                  className="group flex flex-col cursor-pointer transition-transform duration-150 active:scale-98"
                >
                  {/* 1. Imagem no Quadrado Cinza Roblox (#f2f4f5) */}
                  <div className="relative aspect-square w-full rounded-2xl bg-[#f2f4f5] overflow-hidden flex items-center justify-center p-2.5 transition-colors group-hover:bg-[#e8eaed]">
                    {/* Badge 3D se possuir modelo do Roblox */}
                    {product.model_3d_url && (
                      <span
                        className="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-emerald-600/90 text-[10px] font-bold text-white flex items-center gap-1 shadow-xs z-10"
                        title={`Objeto 3D Roblox (.${product.model_3d_format || 'rbxm'}) incluso para download`}
                      >
                        <FileCode2 className="w-2.5 h-2.5" />
                        <span>3D</span>
                      </span>
                    )}

                    {/* Botão de Favoritar (❤️) no canto superior direito */}
                    <button
                      onClick={(e) => toggleFavorite(e, product.item_id)}
                      className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-xs transition-all z-10 cursor-pointer ${
                        favorites.includes(product.item_id)
                          ? 'bg-red-500 text-white'
                          : 'bg-white/90 text-zinc-500 hover:text-red-500 hover:bg-white opacity-80 group-hover:opacity-100'
                      }`}
                      title={
                        favorites.includes(product.item_id)
                          ? 'Remover dos favoritos'
                          : 'Adicionar aos favoritos'
                      }
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          favorites.includes(product.item_id) ? 'fill-white' : ''
                        }`}
                      />
                    </button>

                    {/* Botão Rápido de Carrinho no hover */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-white/95 hover:bg-[#00a2ff] text-zinc-700 hover:text-white flex items-center justify-center shadow-sm transition-all z-10 opacity-0 group-hover:opacity-100 cursor-pointer"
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
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const parent = e.currentTarget.parentElement;
                          if (parent) {
                            const fallback = parent.querySelector('.avatar-fallback');
                            if (fallback) (fallback as HTMLElement).style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}

                    {/* Fallback Silhueta 3D Roblox */}
                    <div
                      className="avatar-fallback w-full h-full flex items-center justify-center"
                      style={{
                        display: product.thumbnail_url ? 'none' : 'flex',
                      }}
                    >
                      <RobloxAvatarPlaceholder />
                    </div>
                  </div>

                  {/* 2. Informações do Item Abaixo do Card */}
                  <div className="pt-2 flex flex-col space-y-0.5">
                    {/* Título do Item */}
                    <h3
                      className="text-xs font-semibold text-[#191919] leading-tight line-clamp-1 group-hover:text-[#00a2ff] transition-colors"
                      title={product.title}
                    >
                      {product.title}
                    </h3>

                    {/* Linha do Criador "De: {Nome} ✔" com nome real da tabela users */}
                    <div className="flex items-center gap-1 text-[11px] text-[#656668] truncate">
                      <span>De</span>
                      <span className="font-medium text-[#393b3d] truncate">
                        {creatorName}
                      </span>
                      <RobloxVerifiedBadge />
                    </div>

                    {/* Preço com Ícone Robux ◎ */}
                    <div className="flex items-center gap-1 pt-0.5 text-xs font-bold text-[#191919]">
                      <RobuxIcon className="w-3.5 h-3.5 text-[#191919]" />
                      <span>{Number(product.price).toLocaleString('pt-BR')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* =========================================================================
       * SLIDE-OVER DRAWER: CARRINHO DE COMPRAS ROBLOX MERCADO
       * ========================================================================= */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col text-[#191919] animate-in slide-in-from-right duration-200">
            {/* Cabeçalho do Carrinho */}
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
                title="Fechar carrinho"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de Itens do Carrinho */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 text-zinc-500">
                  <div className="w-16 h-16 rounded-2xl bg-[#f2f4f5] flex items-center justify-center text-zinc-400">
                    <ShoppingCart className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#191919]">
                      Seu carrinho está vazio
                    </h4>
                    <p className="text-xs text-zinc-500 mt-1">
                      Adicione itens do catálogo do Mercado para realizar pedidos.
                    </p>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="h-9 px-4 rounded-lg bg-[#00a2ff] text-white text-xs font-bold hover:bg-[#008fe6] transition-colors cursor-pointer"
                  >
                    Explorar Catálogo
                  </button>
                </div>
              ) : (
                cart.map(({ product, quantity }) => {
                  const creatorName =
                    product.creator?.username ||
                    (user && product.creator_id === user.user_id
                      ? user.username
                      : 'Criador UGC');

                  return (
                    <div
                      key={product.item_id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#f8f9fa] border border-zinc-200"
                    >
                      <div className="w-14 h-14 rounded-lg bg-[#f2f4f5] overflow-hidden shrink-0 flex items-center justify-center p-1">
                        {product.thumbnail_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveFileUrl(product.thumbnail_url)}
                            alt={product.title}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <RobloxAvatarPlaceholder />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4
                          className="font-semibold text-xs text-[#191919] truncate"
                          title={product.title}
                        >
                          {product.title}
                        </h4>
                        <div className="flex items-center gap-1 text-[11px] text-[#656668] mt-0.5">
                          <span>De</span>
                          <span className="font-medium text-[#393b3d] truncate">
                            {creatorName}
                          </span>
                          <RobloxVerifiedBadge />
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-[#191919] mt-1">
                          <RobuxIcon className="w-3.5 h-3.5 text-[#191919]" />
                          <span>
                            {(Number(product.price) * quantity).toLocaleString('pt-BR')}
                          </span>
                        </div>
                      </div>

                      {/* Controles de Quantidade */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQuantity(product.item_id, -1)}
                          className="w-6 h-6 rounded-md bg-white border border-zinc-300 text-xs font-bold flex items-center justify-center hover:bg-zinc-50 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-4 text-center">
                          {quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(product.item_id, 1)}
                          className="w-6 h-6 rounded-md bg-white border border-zinc-300 text-xs font-bold flex items-center justify-center hover:bg-zinc-50 cursor-pointer"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromCart(product.item_id)}
                          className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md transition-colors ml-1 cursor-pointer"
                          title="Remover do carrinho"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Rodapé do Carrinho com Total e Finalizar */}
            {cart.length > 0 && (
              <div className="p-4 border-t border-zinc-200 bg-[#f8f9fa] space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Itens ({totalCartCount}):</span>
                  <span>R$ {totalCartPrice.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-black text-[#191919]">
                  <span>Total:</span>
                  <div className="flex items-center gap-1.5">
                    <RobuxIcon className="w-4 h-4" />
                    <span>{totalCartPrice.toLocaleString('pt-BR')} Robux</span>
                  </div>
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={isCheckingOut}
                  className="w-full h-10 rounded-lg bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isCheckingOut ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processando Pedido...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Finalizar Compra</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
       * MODAL DE DETALHES DO PRODUTO (Estilo Roblox)
       * ========================================================================= */}
      {isDetailModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 relative shadow-2xl border border-zinc-200 text-[#191919]">
            <button
              onClick={() => {
                setIsDetailModalOpen(false);
                setSelectedProduct(null);
              }}
              className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Visualização de Fotos Multi-Ângulo (Frente, Costas, Lado Esquerdo, Lado Direito) */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Viewer Principal de Ângulo */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className="w-40 h-40 rounded-2xl bg-[#f2f4f5] border border-zinc-200/80 shrink-0 flex items-center justify-center p-2.5 overflow-hidden relative shadow-inner">
                  {currentDetailImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={currentDetailImage}
                      src={resolveFileUrl(currentDetailImage)}
                      alt={`${selectedProduct.title} - ${activeDetailAngle}`}
                      className="w-full h-full object-contain transition-all duration-200"
                    />
                  ) : (
                    <RobloxAvatarPlaceholder />
                  )}
                  {/* Etiqueta do Ângulo Ativo */}
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[9px] font-bold text-white uppercase tracking-wider">
                    {activeDetailAngle === 'front' && 'Frente'}
                    {activeDetailAngle === 'back' && 'Costas'}
                    {activeDetailAngle === 'left' && 'Lado Esq.'}
                    {activeDetailAngle === 'right' && 'Lado Dir.'}
                  </span>
                </div>

                {/* Seletor de 4 Ângulos: Frente, Costas, Lado Esquerdo, Lado Direito */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-xl border border-zinc-200 w-40">
                  {[
                    { key: 'front' as const, label: 'Frente', img: detailAngleImages.front },
                    { key: 'back' as const, label: 'Costas', img: detailAngleImages.back },
                    { key: 'left' as const, label: 'Esq.', img: detailAngleImages.left },
                    { key: 'right' as const, label: 'Dir.', img: detailAngleImages.right },
                  ].map((ang) => {
                    const isActive = activeDetailAngle === ang.key;
                    const hasImg = Boolean(ang.img);

                    return (
                      <button
                        key={ang.key}
                        onClick={() => setActiveDetailAngle(ang.key)}
                        className={`py-1 rounded-md text-[9px] font-bold flex flex-col items-center justify-center transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#00a2ff] text-white shadow-xs'
                            : hasImg
                            ? 'text-zinc-700 hover:bg-zinc-200'
                            : 'text-zinc-400 hover:bg-zinc-200/50 opacity-70'
                        }`}
                        title={hasImg ? `Ver ${ang.label}` : `${ang.label} (Foto não cadastrada)`}
                      >
                        <span>{ang.label}</span>
                        {hasImg ? (
                          <span
                            className={`w-1 h-1 rounded-full mt-0.5 ${
                              isActive ? 'bg-white' : 'bg-emerald-500'
                            }`}
                          />
                        ) : (
                          <span className="w-1 h-1 rounded-full mt-0.5 bg-zinc-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Título, Criador e Preço */}
              <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  {selectedProduct.category?.name || selectedProduct.asset_type.toUpperCase()}
                </span>
                <h2 className="text-xl font-black text-[#191919] leading-tight">
                  {selectedProduct.title}
                </h2>
                <div className="flex items-center justify-center sm:justify-start gap-1 text-xs text-zinc-500">
                  <span>De:</span>
                  <span className="font-semibold text-[#191919]">
                    {selectedProduct.creator?.username ||
                      (user && selectedProduct.creator_id === user.user_id
                        ? user.username
                        : 'Criador UGC')}
                  </span>
                  <RobloxVerifiedBadge />
                </div>
                <div className="flex items-center justify-center sm:justify-start gap-1.5 text-lg font-black text-[#191919] pt-1">
                  <RobuxIcon className="w-4 h-4" />
                  <span>
                    {Number(selectedProduct.price).toLocaleString('pt-BR')} Robux
                  </span>
                  <span className="text-xs text-zinc-400 font-normal">
                    (R$ {Number(selectedProduct.price).toFixed(2)})
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Clique nos botões abaixo da imagem para inspecionar os ângulos de Frente, Costas e Laterais do modelo antes de comprar.
                </p>
              </div>
            </div>

            {/* Informações de Objeto 3D Roblox se anexado */}
            {selectedProduct.model_3d_url && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                      <FileCode2 className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="font-bold text-emerald-900 block truncate">
                        Objeto 3D Roblox Incluso (.{selectedProduct.model_3d_format || 'rbxm'})
                      </span>
                      <span className="text-[11px] text-emerald-700 block truncate">
                        {selectedProduct.model_3d_filename || 'Arquivo pronto para Roblox Studio'}
                        {selectedProduct.model_3d_filesize ? ` • ${(selectedProduct.model_3d_filesize / 1024).toFixed(1)} KB` : ''}
                      </span>
                    </div>
                  </div>

                  <a
                    href={getDownload3DUrl(selectedProduct.item_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0"
                    title="Baixar modelo 3D"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar 3D</span>
                  </a>
                </div>
                <p className="text-[10px] text-emerald-800 leading-tight">
                  Após comprar este produto, você poderá baixar este arquivo 3D a qualquer momento na aba de Pedidos.
                </p>
              </div>
            )}

            {/* Informações de Asset ID e Descrição */}
            <div className="p-3.5 rounded-xl bg-[#f8f9fa] border border-zinc-200 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Roblox Asset ID:</span>
                <div className="flex items-center gap-1.5 font-mono font-semibold text-[#191919]">
                  <span>{selectedProduct.roblox_asset_id || 'Não informado'}</span>
                  {selectedProduct.roblox_asset_id && (
                    <button
                      onClick={() => handleCopy(selectedProduct.roblox_asset_id!)}
                      className="p-1 hover:text-[#00a2ff] cursor-pointer"
                      title="Copiar ID"
                    >
                      {copiedId === selectedProduct.roblox_asset_id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {selectedProduct.description && (
                <div className="pt-2 border-t border-zinc-200">
                  <span className="text-zinc-500 block mb-0.5 font-medium">
                    Descrição:
                  </span>
                  <p className="text-zinc-700 leading-relaxed text-xs">
                    {selectedProduct.description}
                  </p>
                </div>
              )}
            </div>

            {/* Ações do Modal */}
            <div className="pt-2 flex items-center justify-between gap-3">
              {/* Botão de Editar visível apenas para Criadores/Admins */}
              {isCreatorOrAdmin ? (
                <button
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    setIsEditModalOpen(true);
                  }}
                  className="h-10 px-4 rounded-lg border border-zinc-300 text-xs font-bold text-zinc-700 hover:bg-zinc-50 flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Produto</span>
                </button>
              ) : (
                <div />
              )}

              {/* Botões Favoritar e Adicionar ao Carrinho */}
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => toggleFavorite(e, selectedProduct.item_id)}
                  className={`h-10 px-3.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    favorites.includes(selectedProduct.item_id)
                      ? 'border-red-500/30 bg-red-50 text-red-600'
                      : 'border-zinc-300 text-zinc-700 hover:bg-zinc-50'
                  }`}
                  title="Favoritar produto"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favorites.includes(selectedProduct.item_id)
                        ? 'fill-red-500 text-red-500'
                        : ''
                    }`}
                  />
                  <span>
                    {favorites.includes(selectedProduct.item_id)
                      ? 'Favoritado'
                      : 'Favoritar'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    addToCart(selectedProduct);
                    setIsDetailModalOpen(false);
                  }}
                  className="h-10 px-6 rounded-lg bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Adicionar ao Carrinho</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
       * MODAL DE CADASTRO DE PRODUTO (EXCLUSIVO PARA CREATOR / ADMIN)
       * ========================================================================= */}
      {isCreateModalOpen && isCreatorOrAdmin && (
        <CreateProductModal
          userId={user?.user_id ?? 1}
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={() => {
            setIsCreateModalOpen(false);
            showToast('Produto cadastrado com sucesso no banco!');
            fetchDbProducts();
          }}
        />
      )}

      {/* =========================================================================
       * MODAL DE EDIÇÃO DE PRODUTO (EXCLUSIVO PARA CREATOR / ADMIN)
       * ========================================================================= */}
      {isEditModalOpen && selectedProduct && isCreatorOrAdmin && (
        <EditProductModal
          product={selectedProduct}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedProduct(null);
          }}
          onSuccess={() => {
            setIsEditModalOpen(false);
            setSelectedProduct(null);
            showToast('Produto atualizado com sucesso no banco!');
            fetchDbProducts();
          }}
        />
      )}
    </div>
  );
}

/* =========================================================================
 * COMPONENTE MODAL DE CADASTRO DE PRODUTO (Painel Creator)
 * ========================================================================= */
function CreateProductModal({
  userId,
  onClose,
  onSuccess,
}: {
  userId: number;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('55');
  const [assetType, setAssetType] = useState<AssetType>('accessory');
  const [status, setStatus] = useState<ProductStatus>('published');
  const [robloxAssetId, setRobloxAssetId] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg('O título do produto deve ter pelo menos 2 caracteres.');
      return;
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMsg('Informe um preço válido maior que zero.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreateProductPayload = {
        creator_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        price: numPrice,
        currency: 'BRL',
        asset_type: assetType,
        status: status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl.trim() || null,
      };

      await createProduct(payload);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Erro ao cadastrar produto no banco.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-zinc-200 max-w-lg w-full p-6 space-y-5 relative shadow-2xl text-[#191919]">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#00a2ff] text-[10px] font-bold uppercase tracking-wider">
            <span>Painel do Criador</span>
          </div>
          <h3 className="text-xl font-bold text-[#191919]">
            Cadastrar Item no Banco de Dados
          </h3>
          <p className="text-xs text-zinc-500">
            Preencha os dados do modelo UGC para salvar na tabela products do SQL Server.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              Título do Item *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Cavaleiro Sem Cabeça"
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Preço (Robux / R$) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="55"
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Tipo de Item UGC *
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as AssetType)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none cursor-pointer"
              >
                <option value="accessory">Acessório</option>
                <option value="hat">Chapéu / Capuz</option>
                <option value="shirt">Camisa</option>
                <option value="pants">Calça</option>
                <option value="gear">Equipamento</option>
                <option value="other">Outro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Status no Catálogo
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none cursor-pointer"
              >
                <option value="published">Publicado</option>
                <option value="draft">Rascunho</option>
                <option value="pending_review">Em Análise</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Roblox Asset ID
              </label>
              <input
                type="text"
                value={robloxAssetId}
                onChange={(e) => setRobloxAssetId(e.target.value)}
                placeholder="Ex: 9823412"
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              URL da Imagem / Thumbnail
            </label>
            <input
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://exemplo.com/item.png"
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              Descrição
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o item 3D..."
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar no Banco</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =========================================================================
 * COMPONENTE MODAL DE EDIÇÃO DE PRODUTO (Painel Creator)
 * ========================================================================= */
function EditProductModal({
  product,
  onClose,
  onSuccess,
}: {
  product: Product;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description || '');
  const [price, setPrice] = useState(String(product.price));
  const [assetType, setAssetType] = useState<AssetType>(product.asset_type);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [robloxAssetId, setRobloxAssetId] = useState(
    product.roblox_asset_id || ''
  );
  const [thumbnailUrl, setThumbnailUrl] = useState(
    product.thumbnail_url || ''
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMsg('Informe um preço válido maior que zero.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: UpdateProductPayload = {
        title: title.trim(),
        description: description.trim() || null,
        price: numPrice,
        asset_type: assetType,
        status: status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl.trim() || null,
      };

      await updateProduct(product.item_id, payload);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Erro ao editar produto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-zinc-200 max-w-lg w-full p-6 space-y-5 relative shadow-2xl text-[#191919]">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#00a2ff] text-[10px] font-bold uppercase tracking-wider">
            <span>Editar Item #{product.item_id}</span>
          </div>
          <h3 className="text-xl font-bold text-[#191919]">Editar Produto UGC</h3>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              Título do Produto
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Preço ({product.currency})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none cursor-pointer"
              >
                <option value="published">Publicado</option>
                <option value="draft">Rascunho</option>
                <option value="pending_review">Em Revisão</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Tipo de Ativo
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as AssetType)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none cursor-pointer"
              >
                <option value="accessory">Acessório</option>
                <option value="hat">Chapéu / Capuz</option>
                <option value="shirt">Camisa</option>
                <option value="pants">Calça</option>
                <option value="gear">Equipamento</option>
                <option value="other">Outro</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 block mb-1">
                Roblox Asset ID
              </label>
              <input
                type="text"
                value={robloxAssetId}
                onChange={(e) => setRobloxAssetId(e.target.value)}
                className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              URL da Imagem
            </label>
            <input
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 block mb-1">
              Descrição
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#f2f4f5] border border-transparent focus:border-zinc-300 focus:bg-white rounded-lg px-3 py-2 text-xs text-[#191919] focus:outline-none resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Atualizar no Banco</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}