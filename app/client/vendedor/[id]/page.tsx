'use client';

import { cartStore } from '@/lib/cart-store';
import { useCart } from '@/hooks/use-cart';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TbArrowLeft, TbShoppingCart, TbStar, TbSearch, TbCircleCheck, TbPackage, TbBoxMultiple, TbShieldCheck, TbCalendar, TbExternalLink, TbLoader2, TbAlertCircle, TbMessage, TbTrendingUp, TbUser as UserIcon, TbFilter, TbX, TbSend, TbShoppingBag, TbUsers, TbBolt } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { useCurrency } from '@/context/currency-context';
import {
  Product,
  Review,
  SellerProfileData,
  getSellerProfile,
  createSellerReview,
  resolveFileUrl,
} from '@/lib/api';
import { ProductCard } from '@/components/product/product-card';
import { CurrencySwitcher } from '@/components/currency/currency-switcher';
import { VerifiedBadge } from '@/components/product/product-icons';
import { SellerCustomOrderChat } from '@/components/seller/chat';
import {
  FollowIntroModal,
  FollowSellerButton,
  SellerFollowersGrid,
  useFollowState,
  useSellerFollowers,
} from '@/components/seller/follow/follow-seller';
import { BrandLogo } from '@/components/brand/brand-logo';

interface SellerPageProps {
  params: Promise<{ id: string }>;
}

export default function SellerProfilePage({ params }: SellerPageProps) {
  const resolvedParams = React.use(params);
  const rawId = resolvedParams.id;
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { currency } = useCurrency();

  const [profileData, setProfileData] = useState<SellerProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtros de produtos do criador
  const [activeTab, setActiveTab] = useState<'products' | 'reviews' | 'followers'>('products');
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'price_asc' | 'price_desc'>('recent');

  const { count: cartCount } = useCart();

  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const savedFavs = localStorage.getItem('ugc_favorites_ids');
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { }
    return [];
  });

  // Modal de avaliação
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  // Chat em Tempo Real e Pedidos Personalizados
  const [isChatOpen, setIsChatOpen] = useState(false);
  // Seguir com aprovação: só clientes aprovados conversam com o vendedor
  const follow = useFollowState(profileData?.seller.user_id ?? 0, !!profileData?.seller.user_id);
  const [isFollowModalOpen, setIsFollowModalOpen] = useState(false);
  const closeFollowModal = React.useCallback(() => setIsFollowModalOpen(false), []);
  // Lista pública de seguidores aprovados (recarrega quando o vínculo do visitante muda)
  const sellerFollowers = useSellerFollowers(profileData?.seller.user_id ?? 0, follow.state?.status);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('chat') === '1') setIsChatOpen(true);
  }, []);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewProductId, setReviewProductId] = useState<number | undefined>(undefined);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carrega o perfil do vendedor assincronamente sem chamada síncrona dentro do efeito
  useEffect(() => {
    if (!rawId) return;

    let isCancelled = false;

    getSellerProfile(rawId)
      .then((res) => {
        if (!isCancelled) {
          if (res.data) {
            setProfileData(res.data);
          } else {
            setErrorMessage('Vendedor não encontrado no marketplace.');
          }
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          const e = err as { message?: string };
          setErrorMessage(e.message || 'Erro ao carregar o perfil do vendedor.');
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [rawId]);

  // Alternar favorito
  const toggleFavorite = (productId: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  // Adicionar ao carrinho
  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      cartStore.add(product);
      showToast(`"${product.title}" adicionado ao carrinho!`);
    } catch {
      showToast('Erro ao adicionar produto ao carrinho.');
    }
  };

  // Enviar avaliação
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileData?.seller.user_id) return;
    if (!isAuthenticated) {
      showToast('Faça login para avaliar o vendedor.');
      router.push('/auth/login');
      return;
    }

    setIsSubmittingReview(true);
    setReviewError(null);
    try {
      const res = await createSellerReview(profileData.seller.user_id, {
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
        product_id: reviewProductId,
      });

      showToast('Obrigado! Sua avaliação foi publicada com sucesso.');
      setIsReviewModalOpen(false);
      setReviewComment('');
      setReviewRating(5);
      setReviewProductId(undefined);

      // Atualiza lista de avaliações
      if (res.data) {
        setProfileData((prev) => {
          if (!prev) return prev;
          const updatedReviews = [res.data, ...prev.reviews];
          const newAvg =
            Math.round(
              (updatedReviews.reduce((acc, r) => acc + r.rating, 0) / updatedReviews.length) * 10
            ) / 10;
          return {
            ...prev,
            reviews: updatedReviews,
            stats: {
              ...prev.stats,
              total_reviews: updatedReviews.length,
              average_rating: newAvg,
            },
          };
        });
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setReviewError(e.message || 'Erro ao enviar avaliação.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Extração segura para evitar o aviso do React Compiler com optional chaining
  const productsList = profileData?.products;

  // Produtos filtrados e ordenados
  const filteredProducts = useMemo(() => {
    if (!productsList) return [];

    return productsList
      .filter((p) => {
        if (productSearch.trim()) {
          const q = productSearch.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchDesc = p.description?.toLowerCase().includes(q);
          if (!matchTitle && !matchDesc) return false;
        }

        if (categoryFilter !== 'all') {
          if (p.asset_type?.toLowerCase() !== categoryFilter.toLowerCase()) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return Number(a.price) - Number(b.price);
        if (sortBy === 'price_desc') return Number(b.price) - Number(a.price);
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [productsList, productSearch, categoryFilter, sortBy]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0c0e14] text-slate-900 dark:text-zinc-100 flex flex-col items-center justify-center p-6">
        <BrandLogo size={72} className="mb-4" />
        <p className="text-sm font-semibold text-slate-600 dark:text-zinc-400">
          Carregando perfil e vitrine do vendedor...
        </p>
      </div>
    );
  }

  if (errorMessage || !profileData) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0c0e14] text-slate-900 dark:text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center mb-4">
          <TbAlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold mb-2">Vendedor não encontrado</h2>
        <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md mb-6">
          {errorMessage || 'Não foi possível encontrar a conta deste criador UGC.'}
        </p>
        <Link
          href="/client/produtos_view"
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center gap-2"
        >
          <TbArrowLeft className="w-4 h-4" />
          <span>Voltar ao Catálogo</span>
        </Link>
      </div>
    );
  }

  const { seller, stats, reviews } = profileData;
  const bannerSrc = seller.banner_url ? resolveFileUrl(seller.banner_url) : null;
  const avatarSrc = seller.avatar_url ? resolveFileUrl(seller.avatar_url) : null;

  const memberSinceYear = seller.created_at
    ? new Date(seller.created_at).getFullYear()
    : new Date().getFullYear();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0d13] text-slate-900 dark:text-zinc-100 font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-2xl flex items-center gap-2">
            <TbCircleCheck className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Top Header / Navegação */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-[#0c0e14]/85 backdrop-blur-md border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/client/produtos_view"
            className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition-colors"
          >
            <TbArrowLeft className="w-4 h-4" />
            <span>Voltar ao Mercado</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <CurrencySwitcher />

            <Link
              href="/client/carrinho"
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors relative flex items-center gap-1.5 shadow-xs"
              title="Meu Carrinho"
            >
              <TbShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="bg-white text-indigo-700 text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Banner do Perfil do Vendedor */}
      <div className="relative w-full h-44 sm:h-64 lg:h-80 overflow-hidden bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-950 border-b border-slate-200 dark:border-zinc-800">
        {bannerSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerSrc}
            alt={`Banner de ${seller.username}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full relative flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:20px_20px] opacity-25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e14] via-transparent to-transparent" />
            <div className="text-center space-y-1 relative z-10 px-4">
              <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300/80">
                Loja Oficial do Criador UGC
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md">
                @{seller.username}
              </h1>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* Container Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 -mt-16 sm:-mt-20 relative z-10 pb-16 space-y-8">
        {/* Card do Cabeçalho com Avatar, Bio e Estatísticas */}
        <div className="bg-white dark:bg-[#12141c] rounded-3xl border border-slate-200 dark:border-zinc-800/80 p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100 dark:border-zinc-800/70">
            {/* Bloco Esquerda: Avatar & Nome */}
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-4xl font-black shadow-xl shrink-0 overflow-hidden ring-4 ring-white dark:ring-[#12141c]">
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSrc}
                    alt={seller.username}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{seller.username[0]?.toUpperCase() || 'V'}</span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                    {seller.username}
                  </h2>
                  <VerifiedBadge className="w-5 h-5" />
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                    Criador Oficial
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Loja Ativa
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
                  {seller.bio ||
                    'Criador oficial de itens 3D, modelos e ativos digitais exclusivos.'}
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500 dark:text-zinc-500 pt-1">
                  <div className="flex items-center gap-1.5">
                    <TbCalendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Membro desde {memberSinceYear}</span>
                  </div>

                  {sellerFollowers.total !== null && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('followers')}
                      className="flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                    >
                      <TbUsers className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        <strong className="font-bold text-slate-700 dark:text-zinc-300">{sellerFollowers.total}</strong>{' '}
                        {sellerFollowers.total === 1 ? 'seguidor' : 'seguidores'}
                      </span>
                    </button>
                  )}

                  {seller.roblox_profile_url && (
                    <a
                      href={seller.roblox_profile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      <span>Portfólio / Site Oficial</span>
                      <TbExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Bloco Direita: Botões de Ação */}
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 shrink-0">
              <FollowSellerButton follow={follow} onRequestIntro={() => setIsFollowModalOpen(true)} />
              <button
                type="button"
                onClick={() => setIsChatOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md hover:shadow-indigo-500/25 cursor-pointer active:scale-95"
              >
                <TbMessage className="w-4 h-4" />
                <span>Conversar com o vendedor</span>
              </button>

              <button
                type="button"
                onClick={() => setIsReviewModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-xs font-bold flex items-center gap-2 transition-all border border-slate-200 dark:border-zinc-700 cursor-pointer active:scale-95"
              >
                <TbStar className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>Avaliar Vendedor</span>
              </button>
            </div>
          </div>

          {/* Métricas do Vendedor (3 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c0e14] border border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                  Produtos Anunciados
                </span>
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {stats.total_products}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <TbBoxMultiple className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c0e14] border border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                  Vendas Entregues
                </span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {stats.total_sales}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <TbCircleCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0c0e14] border border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                  Avaliação Média
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-black text-amber-500">
                    {stats.average_rating.toFixed(1)}
                  </span>
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TbStar
                        key={star}
                        className={`w-3.5 h-3.5 ${star <= Math.round(stats.average_rating)
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-zinc-700'
                          }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    ({stats.total_reviews})
                  </span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <TbStar className="w-5 h-5 fill-amber-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Abas: Produtos vs Avaliações */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('products')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${activeTab === 'products'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
            >
              <TbPackage className="w-4 h-4" />
              <span>Todos os Produtos ({stats.total_products})</span>
            </button>

            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${activeTab === 'reviews'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
            >
              <TbMessage className="w-4 h-4" />
              <span>Avaliações dos Clientes ({stats.total_reviews})</span>
            </button>

            <button
              onClick={() => setActiveTab('followers')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${activeTab === 'followers'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
            >
              <TbUsers className="w-4 h-4" />
              <span>Seguidores ({sellerFollowers.total ?? '…'})</span>
            </button>
          </div>
        </div>

        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* Barra de Busca e Filtros */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-[#12141c] p-3 rounded-2xl border border-slate-200 dark:border-zinc-800">
              <div className="relative flex-1">
                <TbSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar nos produtos deste vendedor..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-600 transition-colors"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
                >
                  <option value="all">Todas Categorias</option>
                  <option value="hat">Chapéus</option>
                  <option value="shirt">Camisas</option>
                  <option value="pants">Calças</option>
                  <option value="accessory">Acessórios</option>
                  <option value="gear">Equipamentos</option>
                  <option value="other">Outros</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'price_asc' | 'price_desc')}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
                >
                  <option value="recent">Mais Recentes</option>
                  <option value="price_asc">Menor Preço</option>
                  <option value="price_desc">Maior Preço</option>
                </select>
              </div>
            </div>

            {/* Grid de Produtos */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white dark:bg-[#12141c] p-12 rounded-3xl border border-slate-200 dark:border-zinc-800 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center mx-auto text-slate-400">
                  <TbPackage className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                  Nenhum produto encontrado
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                  {productSearch || categoryFilter !== 'all'
                    ? 'Tente ajustar os filtros ou termos da busca para encontrar os itens desejados.'
                    : 'Este vendedor ainda não publicou produtos à venda no marketplace.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {filteredProducts.map((prod) => (
                  <ProductCard
                    key={prod.item_id}
                    product={prod}
                    onAddToCart={handleAddToCart}
                    isFavorite={favoriteIds.includes(prod.item_id)}
                    onToggleFavorite={toggleFavorite}
                    variant="dark"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
         * ABA 2: AVALIAÇÕES DOS CLIENTES
         * ========================================================================= */}
        {activeTab === 'followers' && (
          <SellerFollowersGrid followers={sellerFollowers} sellerName={seller.username} />
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#12141c] p-6 rounded-3xl border border-slate-200 dark:border-zinc-800/80 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
              <div className="flex items-center gap-6 text-center md:text-left">
                <div className="text-center">
                  <span className="text-4xl sm:text-5xl font-black text-amber-500 block">
                    {stats.average_rating.toFixed(1)}
                  </span>
                  <div className="flex items-center justify-center gap-1 my-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <TbStar
                        key={star}
                        className={`w-4 h-4 ${star <= Math.round(stats.average_rating)
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-zinc-700'
                          }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Baseado em {stats.total_reviews} avaliações
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600 dark:text-zinc-400 border-l border-slate-200 dark:border-zinc-800 pl-6">
                  <div className="flex items-center gap-2">
                    <TbShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Todas as avaliações são de compradores reais</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TbBolt className="w-4 h-4 text-indigo-500" />
                    <span>Itens verificados e entregues instantaneamente</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsReviewModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer"
              >
                <TbStar className="w-4 h-4 fill-white" />
                <span>Deixar Minha Avaliação</span>
              </button>
            </div>

            {/* Lista de Avaliações */}
            {reviews.length === 0 ? (
              <div className="bg-white dark:bg-[#12141c] p-12 rounded-3xl border border-slate-200 dark:border-zinc-800 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto">
                  <TbStar className="w-8 h-8 fill-amber-500" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  Nenhuma avaliação recebida ainda
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
                  Seja o primeiro a avaliar os modelos e o atendimento deste criador no marketplace.
                </p>
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors inline-block"
                >
                  Avaliar Agora
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.review_id}
                    className="p-5 rounded-2xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800/80 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-200 to-slate-300 dark:from-zinc-800 dark:to-zinc-700 flex items-center justify-center text-sm font-bold text-slate-800 dark:text-white shrink-0 overflow-hidden">
                          {rev.buyer?.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={resolveFileUrl(rev.buyer.avatar_url)}
                              alt={rev.buyer.username}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{rev.buyer?.username?.[0]?.toUpperCase() || 'C'}</span>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 dark:text-white">
                              @{rev.buyer?.username || 'Comprador Anônimo'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                              <TbCircleCheck className="w-3 h-3" />
                              Comprador Verificado
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <TbStar
                                  key={star}
                                  className={`w-3 h-3 ${star <= rev.rating
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-slate-300 dark:text-zinc-700'
                                    }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] text-slate-400">
                              {new Date(rev.created_at).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        </div>
                      </div>

                      {rev.product && (
                        <Link
                          href={`/client/produtos/${rev.product.item_id}`}
                          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 hover:text-indigo-600 transition-colors shrink-0"
                        >
                          <TbPackage className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[140px] font-medium">
                            {rev.product.title}
                          </span>
                        </Link>
                      )}
                    </div>

                    {rev.comment && (
                      <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed pl-13">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal de Avaliação */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12141c] rounded-3xl border border-slate-200 dark:border-zinc-800 max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <TbStar className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Avaliar vendedor {seller.username}
                </h3>
              </div>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            {reviewError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <TbAlertCircle className="w-4 h-4 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1.5">
                  Sua Nota (1 a 5 Estrelas)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform cursor-pointer"
                    >
                      <TbStar
                        className={`w-7 h-7 ${star <= reviewRating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-zinc-700'
                          }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-2">
                    {reviewRating === 5
                      ? 'Excelente (5/5)'
                      : reviewRating === 4
                        ? 'Muito Bom (4/5)'
                        : reviewRating === 3
                          ? 'Bom (3/5)'
                          : reviewRating === 2
                            ? 'Regular (2/5)'
                            : 'Ruim (1/5)'}
                  </span>
                </div>
              </div>

              {profileData.products.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                    Produto Comprado (Opcional)
                  </label>
                  <select
                    value={reviewProductId ?? ''}
                    onChange={(e) =>
                      setReviewProductId(e.target.value ? Number(e.target.value) : undefined)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                  >
                    <option value="">Nenhum produto específico</option>
                    {profileData.products.map((p) => (
                      <option key={p.item_id} value={p.item_id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                  Comentário ou Experiência
                </label>
                <textarea
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Conte o que achou da qualidade dos modelos 3D, entrega e atendimento deste criador..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-600 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReview ? (
                    <>
                      <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <TbSend className="w-3.5 h-3.5" />
                      <span>Publicar Avaliação</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isFollowModalOpen && (
        <FollowIntroModal follow={follow} sellerName={seller.username} onClose={closeFollowModal} />
      )}

      {/* Widget Flutuante do Chat em Tempo Real e Pedidos Personalizados */}
      <SellerCustomOrderChat
        key={`${seller.user_id}-${user?.user_id ?? 'guest'}`}
        sellerId={seller.user_id}
        follow={follow}
        sellerName={seller.username}
        sellerAvatar={seller.avatar_url || undefined}
        isOpen={isChatOpen}
        onOpen={() => setIsChatOpen(true)}
        onClose={() => setIsChatOpen(false)}
      />
    </div>
  );
}
