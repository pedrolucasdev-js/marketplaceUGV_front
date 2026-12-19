'use client';

import { cartStore } from '@/lib/cart-store';
import { useCart } from '@/hooks/use-cart';
import { HeroBannerMedia, HeroMedia } from '@/components/hero-media';
import heroFrame from '@/components/hero-frame.module.css';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TbSearch, TbShoppingCart, TbCheck, TbPlus, TbX, TbLoader2, TbChevronDown, TbChevronLeft, TbChevronRight, TbLogout2, TbHeart, TbWorld, TbMapPin, TbShieldExclamation, TbTrash, TbStack2, TbCurrency, TbCurrencyDollar, TbHelpCircle, TbMessage, TbTag } from 'react-icons/tb';
import { openJivoChat } from '@/lib/jivo';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  Category,
  getCategories,
  buildCategoryTree,
  getProducts,
  resolveFileUrl,
  getStoreHero,
  StoreHero,
  HeroSlideItem,
} from '@/lib/api';
import { useCurrency } from '@/context/currency-context';
import { ProductCard } from '@/components/product/product-card';
import { CreateProductModal } from '@/components/product/create-product-modal';
import { CATEGORIES_LIST, EcommerceNavbar } from '@/components/ecommerce-navbar';


const PAGE_SIZE = 28;

export default function ProdutosViewPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState(0);

  // Estados de filtros
  const [searchQuery, updateSearchQuery] = useState<string>('');
  const [selectedCategory, updateSelectedCategory] = useState('all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [creatorFilter, updateCreatorFilter] = useState<'all' | 'mine'>('all');

  const setSearchQuery = (value: string) => {
    updateSearchQuery(value);
    if (value.trim() !== searchQuery.trim()) setPage(0);
  };

  const setSelectedCategory = (value: string) => {
    updateSelectedCategory(value);
    setPage(0);
  };

  const setCreatorFilter = (value: 'all' | 'mine') => {
    updateCreatorFilter(value);
    setPage(0);
  };

  useEffect(() => {
    let active = true;
    getCategories({ status: 'active' })
      .then(({ data }) => {
        if (active) setCategories(data);
      })
      .catch(() => {
        // Os filtros por tipo continuam disponíveis se o cadastro estiver indisponível.
      });
    return () => { active = false; };
  }, []);

  // Categorias principais (do master) com as subcategorias (dos vendedores)
  const categoryTree = buildCategoryTree(categories);
  const registeredCategoryFilters = categoryTree.map((category) => ({
    slug: `category:${category.category_id}`,
    label: category.name,
    icon: TbStack2,
  }));
  const selectedCategoryId = selectedCategory.startsWith('category:')
    ? Number(selectedCategory.slice('category:'.length))
    : null;
  const activeRootCategory = selectedCategoryId
    ? categoryTree.find(
        (root) =>
          root.category_id === selectedCategoryId ||
          root.children.some((child) => child.category_id === selectedCategoryId)
      ) ?? null
    : null;

  const { count: cartCount } = useCart();
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const savedFavs = localStorage.getItem('ugc_favorites_ids');
      if (savedFavs) {
        const parsedFavs = JSON.parse(savedFavs);
        if (Array.isArray(parsedFavs)) {
          return parsedFavs.filter((id: number) => Number.isSafeInteger(id) && id > 0);
        }
      }
    } catch { }
    return [];
  });

  // Menu lateral drawer
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Modais
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);

  // Slide ativo do Hero Carousel
  const [currentHeroSlide, setCurrentHeroSlide] = useState<number>(0);
  const [storeHero, setStoreHero] = useState<StoreHero | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';

  const search = searchQuery.trim();
  const creatorId = creatorFilter === 'mine' ? user?.user_id : undefined;

  const fetchDbProducts = useCallback(() => {
    setPage(0);
    setRefresh((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setApiError(null);
      try {
        const isRegisteredCategory = selectedCategory.startsWith('category:');
        const res = await getProducts({
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          creator_id: creatorId,
          asset_type: isRegisteredCategory || selectedCategory === 'all'
            ? undefined
            : selectedCategory as AssetType,
          category_id: isRegisteredCategory ? Number(selectedCategory.slice('category:'.length)) : undefined,
          search: search || undefined,
        }, controller.signal);

        if (!controller.signal.aborted) {
          setDbProducts(res.data.products);
          setTotal(res.data.total);
        }
      } catch {
        if (!controller.signal.aborted) setApiError('Não foi possível carregar os produtos.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [creatorId, selectedCategory, search, page, refresh]);

  useEffect(() => {
    let active = true;
    getStoreHero()
      .then((res) => {
        if (active && res?.data) setStoreHero(res.data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      cartStore.add(product);
      showToast(`"${product.title}" adicionado ao carrinho!`);
    } catch {
      showToast('Erro ao adicionar ao carrinho.');
    }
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

  const defaultHeroSlides = [
    {
      tag: 'PRODUTOS EXCLUSIVOS',
      title: 'Compre itens únicos para publicar no seu projeto.',
      subtitle:
        'Escolha produtos com estoque exclusivo e licença única para evitar cópias.',
      buttonText: 'Ver exclusivos',
      buttonLink: '/client/produtos_view',
      secondaryText: 'Explorar Catálogo',
      secondaryLink: '/client/produtos_view',
      image: '/images/hero-wings.jpg',
      banner: '',
      badge: 'Apenas 1 licença',
      layoutMode: 'side_image' as const,
      textAlign: 'left' as const,
      overlayOpacity: 60,
    },
    {
      tag: 'ESPECIAL HALLOWEEN',
      title: 'Assets 3D Assustadores & Capuzes Místicos.',
      subtitle:
        'Abóboras, fantasias e itens temáticos desenvolvidos por criadores UGC verificados.',
      buttonText: 'Explorar Halloween',
      buttonLink: '/client/produtos_view',
      secondaryText: '',
      secondaryLink: '',
      image: '/images/pumpkin-warrior.jpg',
      banner: '',
      badge: 'Edição Limitada',
      layoutMode: 'side_image' as const,
      textAlign: 'left' as const,
      overlayOpacity: 60,
    },
    {
      tag: 'DESTAQUES DA SEMANA',
      title: 'Veículos, Roupas e Colecionáveis Únicos.',
      subtitle:
        'Modelos 3D com malha otimizada e arquivos prontos para download imediato.',
      buttonText: 'Ver Colecionáveis',
      buttonLink: '/client/produtos_view',
      secondaryText: '',
      secondaryLink: '',
      image: '/images/burger-car.jpg',
      banner: '',
      badge: 'Script & 3D Pronto',
      layoutMode: 'side_image' as const,
      textAlign: 'left' as const,
      overlayOpacity: 60,
    },
  ];

  const heroSlides = useMemo(() => {
    if (!storeHero) {
      return defaultHeroSlides;
    }

    const primarySlide = {
      showText: true,
      tag: storeHero.tag || 'PRODUTOS EXCLUSIVOS',
      title: storeHero.title || 'Compre itens únicos para publicar no seu projeto.',
      subtitle: storeHero.subtitle || '',
      buttonText: storeHero.button_text || 'Ver exclusivos',
      buttonLink: storeHero.button_link || '/client/produtos_view',
      secondaryText: storeHero.secondary_text || '',
      secondaryLink: storeHero.secondary_link || '',
      image: storeHero.image_url || '/images/hero-wings.jpg',
      banner: storeHero.banner_url || '',
      badge: storeHero.badge || '',
      layoutMode: storeHero.layout_mode || 'side_image',
      textAlign: storeHero.text_align || 'left',
      overlayOpacity: storeHero.overlay_opacity ?? 60,
    };

    if (storeHero.slides_json) {
      try {
        const parsed = JSON.parse(storeHero.slides_json);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [
            primarySlide,
            ...parsed.map((s: HeroSlideItem) => ({
              showText: s.showText !== false,
              tag: s.tag || 'DESTAQUE',
              title: s.title || primarySlide.title,
              subtitle: s.subtitle || '',
              buttonText: s.buttonText || primarySlide.buttonText,
              buttonLink: s.buttonLink || primarySlide.buttonLink,
              secondaryText: s.secondaryText || '',
              secondaryLink: s.secondaryLink || '',
              image: s.image || primarySlide.image,
              banner: s.banner || s.image || primarySlide.banner,
              badge: s.badge || primarySlide.badge,
              layoutMode: s.layoutMode || primarySlide.layoutMode,
              textAlign: s.textAlign || primarySlide.textAlign,
              overlayOpacity: s.overlayOpacity ?? primarySlide.overlayOpacity,
            })),
          ];
        }
      } catch { }
    }

    return [primarySlide];
  }, [storeHero]);

  const currentSlideIndex = currentHeroSlide < heroSlides.length ? currentHeroSlide : 0;
  const currentSlide = heroSlides[currentSlideIndex];
  const showSlideText = !('showText' in currentSlide) || currentSlide.showText !== false;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-white flex flex-col font-sans antialiased selection:bg-indigo-500/20 selection:text-indigo-900 dark:selection:bg-[#0070f3]/30 transition-colors duration-200">
      {/* Toast Feedback Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#141620] border border-slate-700 dark:border-zinc-700/80 text-white text-xs font-semibold shadow-2xl flex items-center gap-2">
            <TbCheck className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* NAVBAR OFICIAL ESTILO E-COMMERCE */}
      <EcommerceNavbar
        searchQuery={searchQuery}
        onSearchChange={(q) => setSearchQuery(q)}
        onSearchSubmit={() => fetchDbProducts()}
        selectedCategory={activeRootCategory ? `category:${activeRootCategory.category_id}` : selectedCategory}
        categories={[...CATEGORIES_LIST, ...registeredCategoryFilters]}
        onSelectCategory={setSelectedCategory}
        onCartItemRemoved={() => showToast('Item removido do carrinho.')}
      />

      {/* =========================================================================
       * SEÇÃO HERO PAGE: DINÂMICA (BANNER ATRÁS OU IMAGEM ÚNICA NO CANTO)
       * ========================================================================= */}
      {storeHero?.is_active !== false && (
        <section className={`${heroFrame.container} w-full max-w-[1580px] mx-auto px-4 sm:px-8 pt-8 pb-6 relative group/hero`}>
          <div className="absolute top-10 left-10 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute top-10 right-10 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

          {heroSlides.length > 1 && (
            <button
              onClick={() =>
                setCurrentHeroSlide((currentSlideIndex + heroSlides.length - 1) % heroSlides.length)
              }
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-input/95 hover:bg-muted border border-border text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring flex items-center justify-center transition-all z-20 cursor-pointer shadow-lg"
              title="Slide anterior"
            >
              <TbChevronLeft className="w-4 h-4" />
            </button>
          )}

          {heroSlides.length > 1 && (
            <button
              type="button"
              onClick={() => setCurrentHeroSlide((currentSlideIndex + 1) % heroSlides.length)}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-input/95 hover:bg-muted border border-border text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring flex items-center justify-center transition-all z-20 cursor-pointer shadow-lg"
              aria-label="Próximo slide"
            >
              <TbChevronRight className="w-4 h-4" />
            </button>
          )}

          {/* MODO 1: BANNER ATRÁS (FULL BACKGROUND BANNER) */}
          {currentSlide.layoutMode === 'banner_background' ? (
            <div className={`${heroFrame.frame} flex items-center rounded-3xl border border-zinc-800/80 bg-zinc-950 shadow-2xl`}>
              {currentSlide.banner ? (
                <HeroBannerMedia src={currentSlide.banner} alt="Banner Hero" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-r from-blue-900 via-indigo-950 to-purple-950" />
              )}

              {/* Máscara de opacidade personalizada */}
              <div
                className="absolute inset-0 bg-black transition-opacity"
                style={{ opacity: showSlideText ? (currentSlide.overlayOpacity ?? 60) / 100 : 0 }}
              />

              <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/15 rounded-full blur-[140px] pointer-events-none" />
              <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-500/15 rounded-full blur-[140px] pointer-events-none" />

              <div
                hidden={!showSlideText}
                className={`${heroFrame.copy} relative z-10 w-full max-w-3xl ${currentSlide.textAlign === 'center'
                  ? 'mx-auto text-center items-center'
                  : currentSlide.textAlign === 'right'
                    ? 'ml-auto text-right items-end'
                    : 'text-left items-start'
                  }`}
              >
                {currentSlide.tag && (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 text-[10px] font-bold tracking-wider uppercase backdrop-blur-md">
                    <TbTag className="w-3 h-3 text-blue-400" />
                    <span>{currentSlide.tag}</span>
                  </div>
                )}

                <h1 className={`${heroFrame.title} font-black text-white tracking-tight drop-shadow-xl`}>
                  {currentSlide.title}
                </h1>

                {currentSlide.subtitle && (
                  <p className="text-xs sm:text-base text-zinc-200/90 max-w-xl leading-relaxed drop-shadow-md">
                    {currentSlide.subtitle}
                  </p>
                )}

                <div
                  className={`flex flex-wrap items-center gap-2 ${currentSlide.textAlign === 'center'
                    ? 'justify-center'
                    : currentSlide.textAlign === 'right'
                      ? 'justify-end'
                      : 'justify-start'
                    }`}
                >
                  <Link
                    href={currentSlide.buttonLink || '/client/produtos_view'}
                    className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-xl shadow-blue-600/30 transition-all cursor-pointer active:scale-95"
                  >
                    {currentSlide.buttonText || 'Ver exclusivos'}
                  </Link>

                  {currentSlide.secondaryText && (
                    <Link
                      href={currentSlide.secondaryLink || '/client/produtos_view'}
                      className="px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                    >
                      {currentSlide.secondaryText}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* MODO 2: IMAGEM ÚNICA NO CANTO (SIDE 3D CARD / CORNER IMAGE) */
            <div className={`${heroFrame.frame} ${heroFrame.split} ${showSlideText ? '' : heroFrame.onlyMedia}`}>
              <div
                hidden={!showSlideText}
                className={`${heroFrame.copy} ${currentSlide.textAlign === 'center'
                  ? 'text-center'
                  : currentSlide.textAlign === 'right'
                    ? 'text-right'
                    : 'text-left'
                  }`}
              >
                {currentSlide.tag && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 dark:bg-[#131726] dark:border-blue-500/30 dark:text-blue-400 text-[10px] font-bold tracking-wider uppercase">
                    <TbTag className="w-3 h-3" />
                    <span>{currentSlide.tag}</span>
                  </div>
                )}

                <h1 className={`${heroFrame.title} max-w-xl font-black text-foreground tracking-tight`}>
                  {currentSlide.title}
                </h1>

                {currentSlide.subtitle && (
                  <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed font-normal">
                    {currentSlide.subtitle}
                  </p>
                )}

                <div
                  className={`flex flex-wrap items-center gap-2 ${currentSlide.textAlign === 'center'
                    ? 'justify-center'
                    : currentSlide.textAlign === 'right'
                      ? 'justify-end'
                      : 'justify-start'
                    }`}
                >
                  <Link
                    href={currentSlide.buttonLink || '/client/produtos_view'}
                    className="px-6 py-3 rounded-xl bg-[#0070f3] hover:bg-[#0060df] text-white text-xs sm:text-sm font-bold shadow-xl shadow-blue-600/25 transition-all active:scale-95 cursor-pointer inline-flex items-center"
                  >
                    {currentSlide.buttonText || 'Ver exclusivos'}
                  </Link>

                  {currentSlide.secondaryText && (
                    <Link
                      href={currentSlide.secondaryLink || '/client/produtos_view'}
                      className="px-6 py-3 rounded-xl bg-input hover:bg-muted border border-border text-foreground text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center"
                    >
                      {currentSlide.secondaryText}
                    </Link>
                  )}
                </div>
              </div>

              {/* Lado Direito do Banner: Card 3D Glossy com Badge */}
              <div className={`${heroFrame.media} relative overflow-hidden rounded-3xl border border-border bg-input p-3 shadow-xl dark:shadow-2xl group`}>
                <div className="absolute inset-0 bg-radial-gradient from-blue-500/10 via-transparent to-transparent opacity-80" />

                <HeroMedia
                  src={currentSlide.image || '/images/hero-wings.jpg'}
                  alt="Destaque UGC"
                  className="w-full h-full object-contain drop-shadow-2xl transition-transform duration-500 group-hover:scale-105"
                />

                {showSlideText && currentSlide.badge && (
                  <div className="absolute bottom-4 right-4 px-3 py-1 rounded-lg bg-input/95 backdrop-blur-md border border-border text-[10px] font-semibold text-foreground shadow-md">
                    {currentSlide.badge}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Indicadores de Slide (Dots o • o) */}
          {heroSlides.length > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6">
              {heroSlides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentHeroSlide(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${currentSlideIndex === idx ? 'w-6 bg-blue-500' : 'w-2 bg-muted-foreground hover:bg-foreground'
                    }`}
                  title={`Ir para slide ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* =========================================================================
       * 4. SEÇÃO "MERCADO": BARRA DE FERRAMENTAS E FILTROS
       * ========================================================================= */}
      <section className="w-full max-w-[1580px] mx-auto px-4 sm:px-8 pt-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3">
          {/* Título Mercado */}
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Mercado
          </h2>

          {/* Barra de Filtros Alinhada no Topo Direito */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {/* Input Pesquisar */}
            <div className="relative flex-1 sm:w-60">
              <TbSearch className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Pesquisar itens..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-white dark:bg-[#12141c] border border-slate-300 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:border-indigo-600 dark:focus:border-zinc-700 outline-none transition-colors shadow-2xs"
              />
            </div>

            {/* Dropdown de Categorias */}
            <div className="relative">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-9 pl-3 pr-8 rounded-xl bg-white dark:bg-[#12141c] border border-slate-300 dark:border-zinc-800 text-xs font-semibold text-slate-800 dark:text-zinc-200 appearance-none cursor-pointer focus:outline-none hover:border-slate-400 dark:hover:border-zinc-700 transition-colors shadow-2xs"
              >
                <option value="all" className="dark:bg-zinc-900">Todas</option>
                <option value="hat" className="dark:bg-zinc-900">Chapéus & Cabelos</option>
                <option value="shirt" className="dark:bg-zinc-900">Camisas</option>
                <option value="pants" className="dark:bg-zinc-900">Calças</option>
                <option value="accessory" className="dark:bg-zinc-900">Acessórios</option>
                <option value="gear" className="dark:bg-zinc-900">Equipamentos & 3D</option>
                <option value="other" className="dark:bg-zinc-900">Outros</option>
                {categoryTree.map((root) =>
                  root.children.length === 0 ? (
                    <option key={root.category_id} value={`category:${root.category_id}`} className="dark:bg-zinc-900">
                      {root.name}
                    </option>
                  ) : (
                    <optgroup key={root.category_id} label={root.name} className="dark:bg-zinc-900">
                      <option value={`category:${root.category_id}`} className="dark:bg-zinc-900">
                        Todos em {root.name}
                      </option>
                      {root.children.map((child) => (
                        <option key={child.category_id} value={`category:${child.category_id}`} className="dark:bg-zinc-900">
                          {child.name}
                        </option>
                      ))}
                    </optgroup>
                  )
                )}
              </select>
              <TbChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Botão de Ação Azul */}
            <button
              onClick={() => fetchDbProducts()}
              className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-[#0070f3] dark:hover:bg-[#0060df] text-white flex items-center justify-center shrink-0 transition-all shadow-md shadow-indigo-600/20 dark:shadow-blue-600/20 cursor-pointer"
              title="Filtrar produtos"
            >
              <TbSearch className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segunda Linha de Filtros Secundários */}
        <div className="flex items-center gap-2 pt-1 pb-4">
          <div className="relative">
            <select
              value={creatorFilter}
              onChange={(e) => setCreatorFilter(e.target.value as 'all' | 'mine')}
              className="h-8 pl-3 pr-7 rounded-lg bg-white dark:bg-[#141620] border border-slate-300 dark:border-zinc-800/90 text-[11px] font-semibold text-slate-700 dark:text-zinc-300 appearance-none cursor-pointer focus:outline-none hover:border-slate-400 dark:hover:border-zinc-700 transition-colors shadow-2xs"
            >
              <option value="all" className="dark:bg-zinc-900">Todos os criadores</option>
              {isCreatorOrAdmin && <option value="mine" className="dark:bg-zinc-900">Meus Produtos</option>}
            </select>
            <TbChevronDown className="w-3 h-3 text-slate-400 dark:text-zinc-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Subcategorias da categoria selecionada */}
          {activeRootCategory && activeRootCategory.children.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {[{ category_id: activeRootCategory.category_id, name: `Todos em ${activeRootCategory.name}` }, ...activeRootCategory.children].map((item) => {
                const isActive = selectedCategoryId === item.category_id;
                return (
                  <button
                    key={item.category_id}
                    onClick={() => setSelectedCategory(`category:${item.category_id}`)}
                    className={`h-8 px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 border-indigo-600 text-white dark:bg-[#0070f3] dark:border-[#0070f3]'
                        : 'bg-white dark:bg-[#141620] border-slate-300 dark:border-zinc-800/90 text-slate-700 dark:text-zinc-300 hover:border-slate-400 dark:hover:border-zinc-700'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Limpar filtros */}
          {(selectedCategory !== 'all' || creatorFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedCategory('all');
                setCreatorFilter('all');
                setSearchQuery('');
              }}
              className="h-8 px-2.5 rounded-lg text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-zinc-800/60 transition-colors ml-auto flex items-center gap-1 cursor-pointer"
            >
              <TbX className="w-3 h-3" />
              <span>Limpar filtros</span>
            </button>
          )}
        </div>
      </section>

      {/* =========================================================================
       * 5. GRADE DE PRODUTOS (7 Colunas no desktop, cards que respondem ao tema)
       * ========================================================================= */}
      <main className="w-full max-w-[1580px] mx-auto px-4 sm:px-8 pb-16 flex-1">
        {isLoading ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-zinc-500">
            <TbLoader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-[#0070f3]" />
            <span className="text-xs font-semibold">Carregando catálogo do Mercado...</span>
          </div>
        ) : apiError ? (
          <div role="alert" className="py-16 text-center">
            <p>{apiError}</p>
            <button type="button" className="mt-3 underline" onClick={fetchDbProducts}>Tentar novamente</button>
          </div>
        ) : dbProducts.length === 0 ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center text-center p-8 space-y-3">
            <TbStack2 className="w-10 h-10 text-slate-400 dark:text-zinc-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Nenhum item encontrado</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-500">Tente buscar por outro termo ou limpe os filtros ativos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4">
            {dbProducts.map((product) => (
              <ProductCard
                key={product.item_id}
                product={product}
                currentUserId={user?.user_id}
                currentUsername={user?.username}
                onAddToCart={handleAddToCart}
                isFavorite={favoriteIds.includes(product.item_id)}
                onToggleFavorite={handleToggleFavorite}
                instantDelivery={true}
              />
            ))}
          </div>
        )}
        {!isLoading && !apiError && (page > 0 || total > PAGE_SIZE) && (
          <nav aria-label="Paginação do catálogo" className="mt-6 flex items-center justify-center gap-4 text-sm">
            <button type="button" disabled={page === 0} className="disabled:opacity-40"
              onClick={() => setPage(page - 1)}>Anterior</button>
            <span>Página {page + 1} de {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span>
            <button type="button" disabled={(page + 1) * PAGE_SIZE >= total} className="disabled:opacity-40"
              onClick={() => setPage(page + 1)}>Próxima</button>
          </nav>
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
                  <TbX className="w-4 h-4" />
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
                  {cartCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                      {cartCount}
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

                <Link
                  href="/faq"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-300 hover:bg-zinc-800/60 hover:text-white transition-colors"
                >
                  <TbHelpCircle className="w-4 h-4 text-blue-400" />
                  <span>Central de Ajuda & FAQ</span>
                </Link>
                <button
                  onClick={() => {
                    setIsSidebarOpen(false);
                    openJivoChat();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-emerald-400 hover:bg-emerald-500/10 transition-colors text-left font-semibold cursor-pointer"
                >
                  <TbMessage className="w-4 h-4 text-emerald-400" />
                  <span>Suporte via Chat (Jivo)</span>
                </button>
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
                    <Link
                      href={isCreatorOrAdmin ? '/admin/perfil' : '/client/perfil'}
                      onClick={() => setIsSidebarOpen(false)}
                      className="w-8 h-8 rounded-full bg-[#fbd5b5] text-zinc-900 font-bold text-xs flex items-center justify-center overflow-hidden border border-zinc-700 shrink-0 hover:ring-2 hover:ring-blue-500 transition-all"
                      title="Meu Perfil"
                    >
                      {user.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(user.avatar_url)}
                          alt={user.username}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{user.username[0]?.toUpperCase()}</span>
                      )}
                    </Link>
                    <Link
                      href={isCreatorOrAdmin ? '/admin/perfil' : '/client/perfil'}
                      onClick={() => setIsSidebarOpen(false)}
                      className="flex flex-col min-w-0 hover:opacity-80 transition-opacity"
                    >
                      <span className="text-xs font-bold text-white truncate">{user.username}</span>
                      <span className="text-[10px] text-zinc-500 capitalize">{user.role}</span>
                    </Link>
                  </div>
                  <button
                    onClick={logout}
                    className="p-1.5 text-zinc-500 hover:text-red-400 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Sair"
                  >
                    <TbLogout2 className="w-4 h-4" />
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
       * MODAL / SELETOR DE MOEDA (USD, BRL)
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
                <TbWorld className="w-4 h-4 text-blue-400" />
                Preferências de Moeda
              </h3>
              <button
                onClick={() => setIsCurrencyModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <TbX className="w-4 h-4" />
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
                {currency === 'BRL' && <TbCheck className="w-4 h-4 text-blue-400" />}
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
                {currency === 'USD' && <TbCheck className="w-4 h-4 text-blue-400" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
