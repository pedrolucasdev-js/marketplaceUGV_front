'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShoppingCart,
  Check,
  Plus,
  X,
  Loader2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Heart,
  Globe,
  MapPin,
  Sparkles,
  ShieldAlert,
  Trash2,
  Layers,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  getProducts,
  resolveFileUrl,
} from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { ProductCard } from '@/components/product/product-card';
import { CreateProductModal } from '@/components/product/create-product-modal';
import { RobuxIcon, RobloxVerifiedBadge } from '@/components/product/product-icons';

// Re-exportações compatíveis para evitar quebras em outros componentes
export {
  RobuxIcon,
  RobloxVerifiedBadge,
  RobloxAvatarPlaceholder,
} from '@/components/product/product-icons';

export interface CartItem {
  product: Product;
  quantity: number;
}

export default function ProdutosViewPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Estados de filtros
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<AssetType | 'all'>('all');
  const [creatorFilter, setCreatorFilter] = useState<'all' | 'mine'>('all');

  // Carrinho e Favoritos
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  // Menu lateral drawer
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Modais
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);

  // Slide ativo do Hero Carousel
  const [currentHeroSlide, setCurrentHeroSlide] = useState<number>(0);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  /*
   * Puxa produtos reais do banco de dados Fastify
   */
  const fetchDbProducts = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);

    try {
      const params: Parameters<typeof getProducts>[0] = {
        limit: 100,
      };

      if (creatorFilter === 'mine' && user?.user_id) {
        params.creator_id = user.user_id;
      }

      if (selectedCategory !== 'all') {
        params.asset_type = selectedCategory;
      }

      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const res = await getProducts(params);
      setDbProducts(res.data.products || []);
    } catch {
      setApiError('Banco de dados Fastify em modo de cache local.');
    } finally {
      setIsLoading(false);
    }
  }, [creatorFilter, selectedCategory, searchQuery, user]);

  useEffect(() => {
    fetchDbProducts();

    // Sincroniza carrinho do localStorage e remove resquícios de produtos fakes
    try {
      const savedCart = localStorage.getItem('ugc_user_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          const realItemsOnly = parsed.filter((it: CartItem) => it?.product && Number(it.product.item_id) < 9000);
          setCartItems(realItemsOnly);
          localStorage.setItem('ugc_user_cart', JSON.stringify(realItemsOnly));
        } else {
          setCartItems([]);
        }
      } else {
        setCartItems([]);
      }

      const savedFavs = localStorage.getItem('ugc_favorites_ids');
      if (savedFavs) {
        const parsedFavs = JSON.parse(savedFavs);
        if (Array.isArray(parsedFavs)) {
          const realFavs = parsedFavs.filter((id: number) => Number(id) < 9000);
          setFavoriteIds(realFavs);
          localStorage.setItem('ugc_favorites_ids', JSON.stringify(realFavs));
        }
      }
    } catch {
      setCartItems([]);
    }
  }, [fetchDbProducts]);

  // Salvar alterações do carrinho
  const updateCart = (items: CartItem[]) => {
    setCartItems(items);
    localStorage.setItem('ugc_user_cart', JSON.stringify(items));
  };

  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const existingIdx = cartItems.findIndex(
      (it) => it.product.item_id === product.item_id
    );

    let updated: CartItem[];
    if (existingIdx >= 0) {
      updated = [...cartItems];
      updated[existingIdx].quantity += 1;
    } else {
      updated = [{ product, quantity: 1 }, ...cartItems];
    }

    updateCart(updated);
    showToast(`"${product.title}" adicionado ao carrinho!`);
  };

  const handleRemoveFromCart = (productId: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = cartItems.filter((it) => it.product.item_id !== productId);
    updateCart(updated);
    showToast('Item removido do carrinho.');
  };

  const handleToggleFavorite = (productId: number, e: React.MouseEvent) => {
    e.preventDefault();
    try {
      let updated: number[];
      if (favoriteIds.includes(productId)) {
        updated = favoriteIds.filter((id) => id !== productId);
        showToast('Removido dos favoritos.');
      } else {
        updated = [...favoriteIds, productId];
        showToast('Adicionado aos favoritos!');
      }
      setFavoriteIds(updated);
      localStorage.setItem('ugc_favorites_ids', JSON.stringify(updated));
    } catch { }
  };

  // Combina mostruário oficial + produtos reais do banco de dados Fastify
  const allProducts = useMemo(() => {
    // Evita duplicatas se algum item do mostruário existir no banco
    const dbIds = new Set(dbProducts.map((p) => p.item_id));


    return [...dbProducts];
  }, [dbProducts]);

  // Filtragem no cliente
  const filteredProducts = useMemo(() => {
    let result = [...allProducts];

    // Busca textual
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.creator?.username.toLowerCase().includes(q)
      );
    }

    // Categoria
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.asset_type === selectedCategory);
    }

    // Criador
    if (creatorFilter === 'mine' && user?.user_id) {
      result = result.filter((p) => p.creator_id === user.user_id);
    }

    return result;
  }, [allProducts, searchQuery, selectedCategory, creatorFilter, user]);

  // Dados dos slides do Hero Showcase
  const heroSlides = [
    {
      tag: 'PRODUTOS EXCLUSIVOS',
      title: 'Compre itens únicos para publicar no seu projeto.',
      subtitle:
        'Escolha produtos com estoque exclusivo e licença única para evitar cópias.',
      buttonText: 'Ver exclusivos',
      image: '/images/hero-wings.jpg',
      badge: 'Apenas 1 licença',
    },
    {
      tag: 'ESPECIAL HALLOWEEN',
      title: 'Assets 3D Assustadores & Capuzes Místicos.',
      subtitle:
        'Abóboras, fantasias e itens temáticos desenvolvidos por criadores UGC verificados.',
      buttonText: 'Explorar Halloween',
      image: '/images/pumpkin-warrior.jpg',
      badge: 'Edição Limitada',
    },
    {
      tag: 'DESTAQUES DA SEMANA',
      title: 'Veículos, Roupas e Colecionáveis Únicos.',
      subtitle:
        'Modelos 3D com malha otimizada e arquivos prontos para download imediato.',
      buttonText: 'Ver Colecionáveis',
      image: '/images/burger-car.jpg',
      badge: 'Script & 3D Pronto',
    },
  ];

  const currentSlide = heroSlides[currentHeroSlide] || heroSlides[0];

  // Cálculo total do carrinho
  const cartTotalRobux = cartItems.reduce((acc, it) => {
    const p = it.product;
    const priceNum = Number(p.price) || 0;
    return acc + priceNum * it.quantity;
  }, 0);

  return (
    <div className="min-h-screen bg-[#08090d] text-white flex flex-col font-sans antialiased selection:bg-[#0070f3]/30">
      {/* Toast Feedback Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-[#141620] border border-zinc-700/80 text-white text-xs font-semibold shadow-2xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* =========================================================================
       * 1. HEADER PRINCIPAL (Exatamente como a barra superior da imagem)
       * ========================================================================= */}
      <header className="w-full bg-[#0b0d13] border-b border-[#1c1f2a] sticky top-0 z-40 px-3 sm:px-6 py-2.5">
        <div className="max-w-[1580px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Lado Esquerdo: Botão Chevron ">" e Logo "UGC Creators Devs" */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">


            {/* Botão de Toggle da Sidebar ">" */}
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-8 h-8 rounded-lg bg-[#141620] hover:bg-[#1f2230] border border-zinc-800 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Abrir navegação lateral"
            >
              <ChevronRight
                className={`w-4 h-4 transition-transform duration-200 ${isSidebarOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {/* Logo UGC */}
            <Link href="/client/home" className="flex items-center gap-2.5 group">
              <div className="flex flex-col">
                <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-blue-400 transition-colors leading-tight">
                  Blox Tradder
                </span>
                <span className="text-[10px] text-zinc-400 font-medium">
                  Venda rapido e facil
                </span>
              </div>
            </Link>
          </div>

          {/* Centro: Barra de Pesquisa Estilizada */}
          <div className="relative flex-1 max-w-xl mx-2 sm:mx-4 hidden md:block">
            <div className="flex items-center w-full h-10 px-4 rounded-full bg-[#12141c] border border-zinc-800 focus-within:border-zinc-600 focus-within:ring-1 focus-within:ring-blue-500/40 transition-all">
              <input
                type="text"
                placeholder="Buscar cabelos, acessórios, mapas, scripts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs text-white placeholder-zinc-500 bg-transparent outline-none pr-2"
              />
              <button
                type="button"
                onClick={() => fetchDbProducts()}
                className="w-7 h-7 rounded-full bg-[#1b1e2b] hover:bg-blue-600 text-zinc-400 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                title="Pesquisar"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Lado Direito: Entrar, Vender, PT-BR, Avatar e Carrinho */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Botão Entrar */}
            {isAuthenticated && user ? (
              null
            ) : (
              <Link
                href="/auth/login"
                className="h-8 px-3.5 rounded-lg bg-[#141620] hover:bg-[#1e2230] border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white flex items-center transition-colors"
              >
                Entrar
              </Link>
            )}

            {/* Seletor PT-BR / Moeda */}
            <button
              onClick={() => setIsCurrencyModalOpen(true)}
              className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#141620] hover:bg-[#1e2230] border border-zinc-800 text-xs font-semibold text-zinc-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Alternar moeda e idioma"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">PT-BR</span>
              <ChevronDown className="w-3 h-3 text-zinc-500" />
            </button>

       
            <Link
              href={isAuthenticated ? (isCreatorOrAdmin ? '/admin/perfil' : '/client/perfil') : '/auth/login'}
              className="w-8 h-8 rounded-full bg-[#fbd5b5] text-zinc-900 border border-zinc-700 flex items-center justify-center font-bold text-xs overflow-hidden hover:ring-2 hover:ring-blue-500 transition-all shrink-0"
              title={user ? user.username : 'Fazer login'}
            >
              {user?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
              ) : (
                <span>{user ? user.username[0]?.toUpperCase() : 'U'}</span>
              )}
            </Link>

        
            <div className="relative">
              <button
                onClick={() => setIsCartOpen(!isCartOpen)}
                className="relative w-8 h-8 rounded-lg bg-[#141620] hover:bg-[#1e2230] border border-zinc-800 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
                title="Carrinho de compras"
              >
                <ShoppingCart className="w-4 h-4" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md">
                    {cartItems.length}
                  </span>
                )}
              </button>

              {/* POPUP / GAVETA DO CARRINHO */}
              {isCartOpen && (
                <div className="absolute right-0 top-11 w-80 sm:w-88 bg-[#12141c] border border-zinc-800 rounded-2xl p-4 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 text-white">
                  {/* Cabeçalho do Carrinho */}
                  <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        Carrinho de compras ({cartItems.length})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4 text-zinc-400" />
                      <button
                        onClick={() => setIsCartOpen(false)}
                        className="text-zinc-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Lista de Itens com Checkbox */}
                  <div className="py-3 space-y-3 max-h-64 overflow-y-auto no-scrollbar">
                    {cartItems.length === 0 ? (
                      <div className="text-center py-6 text-xs text-zinc-500">
                        Seu carrinho está vazio.
                      </div>
                    ) : (
                      cartItems.map((item) => {
                        const thumb = resolveFileUrl(
                          item.product.image_front_url || item.product.thumbnail_url
                        );
                        return (
                          <div
                            key={item.product.item_id}
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-[#0e1017] border border-zinc-800/80 group"
                          >
                            <input
                              type="checkbox"
                              defaultChecked
                              className="w-3.5 h-3.5 rounded border-zinc-700 text-blue-600 focus:ring-0 accent-blue-600 cursor-pointer"
                            />
                            <div className="w-10 h-10 rounded-lg bg-[#141620] overflow-hidden flex items-center justify-center shrink-0 p-1">
                              {thumb ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={thumb}
                                  alt={item.product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <div className="text-[8px] text-zinc-600">3D</div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-xs font-medium text-zinc-200 truncate leading-snug">
                                {item.product.title}
                              </h4>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs font-extrabold text-white flex items-center gap-0.5">
                                  <RobuxIcon className="w-3 h-3 text-zinc-300" />
                                  {item.product.price}
                                </span>
                                <span className="text-[10px] text-zinc-500 line-through">
                                  {Math.round(Number(item.product.price) * 1.25)}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={(e) => handleRemoveFromCart(item.product.item_id, e)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-colors cursor-pointer"
                              title="Remover"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Linha de Economia Plus */}
                  <div className="py-2 px-3 rounded-lg bg-[#161822] border border-zinc-800 flex items-center justify-between text-[11px] text-zinc-300 mb-3">
                    <span className="flex items-center gap-1.5 text-zinc-300">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      Economize 7 com o Plus
                    </span>
                  </div>

                  {/* Resumo Total */}
                  <div className="flex items-center justify-between pb-3 text-xs">
                    <span className="text-zinc-400">Total: {cartItems.length} itens</span>
                    <span className="text-sm font-extrabold text-white flex items-center gap-1">
                      <RobuxIcon className="w-3.5 h-3.5 text-zinc-200" />
                      {cartTotalRobux}
                    </span>
                  </div>

                  {/* Botão Comprar */}
                  <Link
                    href="/client/carrinho"
                    className="w-full py-2.5 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs font-bold flex items-center justify-center transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
                  >
                    Comprar
                  </Link>

                  {/* Aviso de Fundos */}
                  <p className="text-[10px] text-zinc-500 text-center mt-2.5">
                    Você não tem fundos suficientes para esta transação
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* =========================================================================
       * 2. SUB-BARRA DE NAVEGAÇÃO (Categorias, Ofertas, Exclusivos, Favoritos...)
       * ========================================================================= */}
      <nav className="w-full bg-[#0a0b10] border-b border-[#181a24] px-3 sm:px-6 py-2 text-xs">
        <div className="max-w-[1580px] mx-auto flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          {/* Lado Esquerdo: Tag Pin Produtos digitais */}
          <div className="flex items-center gap-2 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="font-bold text-white">Produtos digitais</span>
            <span className="text-zinc-500 text-[11px]">Compra internacional</span>
          </div>

          {/* Centro: Links de Navegação */}
          <div className="flex items-center gap-4 sm:gap-6 shrink-0">
            {/* Dropdown Categorias */}
            <div className="relative group">
              <button className="flex items-center gap-1 text-zinc-300 hover:text-white font-medium transition-colors cursor-pointer">
                <span>Categorias</span>
                <ChevronDown className="w-3 h-3 text-zinc-500" />
              </button>
              <div className="absolute top-full left-0 mt-1 w-44 bg-[#12141c] border border-zinc-800 rounded-xl p-1.5 shadow-2xl opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-all z-30">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'all' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Todas as Categorias
                </button>
                <button
                  onClick={() => setSelectedCategory('hat')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'hat' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Chapéus & Capuzes
                </button>
                <button
                  onClick={() => setSelectedCategory('shirt')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'shirt' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Camisas
                </button>
                <button
                  onClick={() => setSelectedCategory('pants')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'pants' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Calças
                </button>
                <button
                  onClick={() => setSelectedCategory('accessory')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'accessory' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Acessórios
                </button>
                <button
                  onClick={() => setSelectedCategory('gear')}
                  className={`w-full text-left px-3 py-1.5 text-xs rounded-lg transition-colors ${selectedCategory === 'gear' ? 'bg-blue-600/20 text-blue-400 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                  Equipamentos
                </button>
              </div>
            </div>

            <button
              onClick={() => showToast('Filtrando pelas melhores ofertas!')}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Ofertas
            </button>
            <button
              onClick={() => showToast('Exibindo itens mais vendidos!')}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Mais vendidos
            </button>
            <button
              onClick={() => showToast('Itens com estoque exclusivo filtrados!')}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Exclusivos
            </button>
            <button
              onClick={() => showToast('Módulo de pedidos personalizados disponível em breve!')}
              className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Pedidos personalizados
            </button>
          </div>

          {/* Lado Direito: Favoritos e Minha Conta */}
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/client/favoritos"
              className="text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
            >
              <span>Favoritos</span>
              {favoriteIds.length > 0 && (
                <span className="text-[10px] bg-rose-500/20 text-rose-400 px-1.5 rounded-full font-bold">
                  {favoriteIds.length}
                </span>
              )}
            </Link>
            <Link
              href={isAuthenticated ? '/client/perfil' : '/auth/login'}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              Minha conta
            </Link>
          </div>
        </div>
      </nav>

      {/* =========================================================================
       * 3. HERO SHOWCASE COM BANNER 3D (Design idêntico ao da imagem)
       * ========================================================================= */}
      <section className="w-full max-w-[1580px] mx-auto px-4 sm:px-8 pt-8 pb-6 relative">
        {/* Luzes de fundo atmosféricas sutis */}
        <div className="absolute top-10 left-10 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-10 right-10 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Botão de navegação circular da esquerda "<" */}
        <button
          onClick={() =>
            setCurrentHeroSlide((prev) => (prev === 0 ? heroSlides.length - 1 : prev - 1))
          }
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#141620]/80 hover:bg-[#1f2230] border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-all z-20 cursor-pointer shadow-lg"
          title="Slide anterior"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Conteúdo Principal do Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center px-4 sm:px-8">
          {/* Lado Esquerdo do Banner: Título, Tag e Botão */}
          <div className="lg:col-span-7 space-y-5">
            {/* Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#131726] border border-blue-500/30 text-blue-400 text-[10px] font-bold tracking-wider uppercase">
              {currentSlide.tag}
            </div>

            {/* Título Principal */}
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.12] max-w-xl">
              {currentSlide.title}
            </h1>

            {/* Subtítulo */}
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md leading-relaxed font-normal">
              {currentSlide.subtitle}
            </p>

            {/* Botão CTA Principal */}
            <div className="pt-2">
              <button
                onClick={() => {
                  showToast('Exibindo produtos exclusivos do catálogo!');
                }}
                className="px-6 py-3 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs sm:text-sm font-bold shadow-xl shadow-blue-600/25 transition-all active:scale-95 cursor-pointer"
              >
                {currentSlide.buttonText}
              </button>
            </div>
          </div>

          {/* Lado Direito do Banner: Card 3D Glossy com Badge */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[420px] aspect-[4/3] rounded-3xl bg-[#10121a] border border-zinc-800/80 shadow-2xl p-6 flex items-center justify-center overflow-hidden group">
              {/* Glow sutil dentro do card */}
              <div className="absolute inset-0 bg-radial-gradient from-blue-500/10 via-transparent to-transparent opacity-80" />

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentSlide.image}
                alt="Destaque UGC"
                className="w-full h-full object-contain drop-shadow-2xl transition-transform duration-500 group-hover:scale-105"
              />

              {/* Tag Overlaid no canto inferior direito */}
              <div className="absolute bottom-4 right-4 px-3 py-1 rounded-lg bg-[#141622]/90 backdrop-blur-md border border-zinc-700/80 text-[10px] font-semibold text-zinc-200 shadow-md">
                {currentSlide.badge}
              </div>
            </div>
          </div>
        </div>

        {/* Indicadores de Slide (Dots o • o) */}
        <div className="flex items-center justify-center gap-2 pt-6">
          {heroSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentHeroSlide(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${currentHeroSlide === idx ? 'w-6 bg-blue-500' : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                }`}
              title={`Ir para slide ${idx + 1}`}
            />
          ))}
        </div>
      </section>

      {/* =========================================================================
       * 4. SEÇÃO "MERCADO": BARRA DE FERRAMENTAS E FILTROS
       * ========================================================================= */}
      <section className="w-full max-w-[1580px] mx-auto px-4 sm:px-8 pt-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3">
          {/* Título Mercado */}
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Mercado
          </h2>

          {/* Barra de Filtros Alinhada no Topo Direito */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {/* Input Pesquisar */}
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Pesquisar"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#12141c] border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:border-zinc-700 outline-none"
              />
            </div>

            {/* Dropdown de Categorias */}
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as AssetType | 'all')}
                className="h-9 pl-3 pr-8 rounded-lg bg-[#12141c] border border-zinc-800 text-xs font-medium text-zinc-200 appearance-none cursor-pointer focus:outline-none hover:border-zinc-700"
              >
                <option value="all">Todas</option>
                <option value="hat">Chapéus</option>
                <option value="shirt">Camisas</option>
                <option value="pants">Calças</option>
                <option value="accessory">Acessórios</option>
                <option value="gear">Equipamentos</option>
                <option value="other">Outros</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Botão de Ação Azul */}
            <button
              onClick={() => fetchDbProducts()}
              className="w-9 h-9 rounded-lg bg-[#0070f3] hover:bg-[#0060df] text-white flex items-center justify-center shrink-0 transition-colors shadow-md shadow-blue-600/20 cursor-pointer"
              title="Filtrar produtos"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segunda Linha de Filtros Secundários */}
        <div className="flex items-center gap-2 pt-1 pb-4">
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as AssetType | 'all')}
              className="h-8 pl-3 pr-7 rounded-lg bg-[#141620] border border-zinc-800/90 text-[11px] font-medium text-zinc-300 appearance-none cursor-pointer focus:outline-none hover:border-zinc-700"
            >
              <option value="all">Todas</option>
              <option value="hat">Chapéus</option>
              <option value="shirt">Camisas</option>
              <option value="pants">Calças</option>
              <option value="accessory">Acessórios</option>
              <option value="gear">Equipamentos</option>
            </select>
            <ChevronDown className="w-3 h-3 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={creatorFilter}
              onChange={(e) => setCreatorFilter(e.target.value as 'all' | 'mine')}
              className="h-8 pl-3 pr-7 rounded-lg bg-[#141620] border border-zinc-800/90 text-[11px] font-medium text-zinc-300 appearance-none cursor-pointer focus:outline-none hover:border-zinc-700"
            >
              <option value="all">Todos os criadores</option>
              {isCreatorOrAdmin && <option value="mine">Meus Produtos</option>}
            </select>
            <ChevronDown className="w-3 h-3 text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Limpar filtros */}
          {(selectedCategory !== 'all' || creatorFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setCreatorFilter('all');
                setSearchQuery('');
              }}
              className="h-8 px-2.5 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors ml-auto flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* =========================================================================
       * 5. GRADE DE PRODUTOS (7 Colunas no desktop, cards idênticos aos da imagem)
       * ========================================================================= */}
      <main className="w-full max-w-[1580px] mx-auto px-4 sm:px-8 pb-16 flex-1">
        {isLoading && dbProducts.length === 0 ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center gap-3 text-zinc-500">
            <Loader2 className="w-8 h-8 animate-spin text-[#0070f3]" />
            <span className="text-xs">Carregando catálogo do Mercado...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center text-center p-8 space-y-3">
            <Layers className="w-10 h-10 text-zinc-600" />
            <h3 className="text-base font-bold text-white">Nenhum item encontrado</h3>
            <p className="text-xs text-zinc-500">Tente buscar por outro termo ou limpe os filtros ativos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.item_id}
                product={product}
                currentUserId={user?.user_id}
                currentUsername={user?.username}
                onAddToCart={handleAddToCart}
                isFavorite={favoriteIds.includes(product.item_id)}
                onToggleFavorite={handleToggleFavorite}
                variant="dark"
                instantDelivery={true}
              />
            ))}
          </div>
        )}
      </main>

      {/* =========================================================================
       * DRAWER LATERAL DE NAVEGAÇÃO RÁPIDA (Disparado pelo botão ">" do topo)
       * ========================================================================= */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop escuro */}
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Painel lateral */}
          <div className="relative w-72 max-w-full bg-[#0d0f16] border-r border-zinc-800 p-5 flex flex-col justify-between z-10 animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0070f3] flex items-center justify-center font-bold text-white text-xs">
                    UGC
                  </div>
                  <span className="font-bold text-sm text-white">Menu de Acesso</span>
                </div>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-4 space-y-1 text-xs">
                <Link
                  href="/client/home"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-blue-600/10 text-blue-400 font-bold border border-blue-500/20"
                >
                  <span>Explorar Mercado UGC</span>
                </Link>
                <Link
                  href="/client/carrinho"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                >
                  <span>Carrinho de Compras</span>
                  {cartItems.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                      {cartItems.length}
                    </span>
                  )}
                </Link>
                <Link
                  href="/client/favoritos"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                >
                  <span>Favoritos</span>
                  {favoriteIds.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-[10px] font-bold">
                      {favoriteIds.length}
                    </span>
                  )}
                </Link>
                <Link
                  href="/client/pedidos"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                >
                  <span>Meus Pedidos</span>
                </Link>

                {isCreatorOrAdmin && (
                  <div className="pt-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-3">
                      Área do Criador UGC
                    </span>
                    <div className="mt-1 space-y-1">
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setIsSidebarOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                      >
                        <span>Painel & Métricas</span>
                      </Link>
                      <button
                        onClick={() => {
                          setIsSidebarOpen(false);
                          setIsCreateModalOpen(true);
                        }}
                        className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors cursor-pointer"
                      >
                        <span>Cadastrar Novo Produto</span>
                      </button>
                      <Link
                        href="/admin/estoque"
                        onClick={() => setIsSidebarOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                      >
                        <span>Estoque & Catálogo</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Rodapé do Menu */}
            <div className="pt-4 border-t border-zinc-800">
              {isAuthenticated && user ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#fbd5b5] text-zinc-900 font-bold text-xs flex items-center justify-center">
                      {user.username[0]?.toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-white">{user.username}</span>
                      <span className="text-[10px] text-zinc-500 capitalize">{user.role}</span>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Sair"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  className="w-full py-2.5 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs font-bold flex items-center justify-center transition-colors"
                >
                  Entrar na Conta
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
       * MODAL DE CADASTRO DE PRODUTO (Para criadores e admins)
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
       * MODAL / SELETOR DE MOEDA (USD, BRL, ROBUX)
       * ========================================================================= */}
      {isCurrencyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsCurrencyModalOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-[#12141c] border border-zinc-800 p-5 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-400" />
                Preferências de Moeda
              </h3>
              <button
                onClick={() => setIsCurrencyModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Escolha como deseja visualizar os preços no marketplace:
            </p>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setCurrency('BRL');
                  setIsCurrencyModalOpen(false);
                  showToast('Preços exibidos em Reais (R$)');
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all ${currency === 'BRL'
                  ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                  : 'border-zinc-800 bg-[#161822] text-zinc-300 hover:bg-[#1a1d28]'
                  }`}
              >
                <span>Real Brasileiro (R$ - BRL)</span>
                {currency === 'BRL' && <Check className="w-4 h-4 text-blue-400" />}
              </button>

              <button
                onClick={() => {
                  setCurrency('USD');
                  setIsCurrencyModalOpen(false);
                  showToast('Preços exibidos em Dólares ($)');
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all ${currency === 'USD'
                  ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                  : 'border-zinc-800 bg-[#161822] text-zinc-300 hover:bg-[#1a1d28]'
                  }`}
              >
                <span>Dólar Americano ($ - USD)</span>
                {currency === 'USD' && <Check className="w-4 h-4 text-blue-400" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}