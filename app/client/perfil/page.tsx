'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Mail,
  Heart,
  Receipt,
  ShoppingCart,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Camera,
  Search,
  User as UserIcon,
  Save,
  ShieldCheck,
  Link as LinkIcon,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { resolveFileUrl, uploadImage, updateProfile, Product, getProducts } from '@/lib/api';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';
import { ProductCard } from '@/components/product/product-card';

export default function ClientPerfilPage() {
  const { user, updateUser } = useAuth();
  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('ugc_favorites_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id: number) => !isNaN(Number(id)));
        }
      }
    } catch { }
    return [];
  });

  const [ordersCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const orders = JSON.parse(localStorage.getItem('ugc_user_orders') || '[]');
      return Array.isArray(orders) ? orders.length : 0;
    } catch {
      return 0;
    }
  });

  const [favoritesCount, setFavoritesCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = localStorage.getItem('ugc_favorites_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id: number) => !isNaN(Number(id))).length;
        }
      }
    } catch { }
    return 0;
  });

  const [cartCount] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const cart = JSON.parse(localStorage.getItem('ugc_user_cart') || '[]');
      return Array.isArray(cart)
        ? cart.reduce((acc: number, item: { quantity?: number }) => acc + (item.quantity || 1), 0)
        : 0;
    } catch {
      return 0;
    }
  });

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [profileToast, setProfileToast] = useState<string | null>(null);

  // Formulário da Aside de Edição do Perfil
  const [formUsername, setFormUsername] = useState(user?.username || '');
  const [formBio, setFormBio] = useState(user?.bio || '');
  const [formRobloxId, setFormRobloxId] = useState(user?.roblox_user_id || '');
  const [formRobloxUrl, setFormRobloxUrl] = useState(user?.roblox_profile_url || '');
  const [formPixKey, setFormPixKey] = useState(user?.pix_key || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Sincroniza formulário caso user mude
  useEffect(() => {
    if (user) {
      setFormUsername(user.username || '');
      setFormBio(user.bio || '');
      setFormRobloxId(user.roblox_user_id || '');
      setFormRobloxUrl(user.roblox_profile_url || '');
      setFormPixKey(user.pix_key || '');
    }
  }, [user]);

  // Toast temporário para favoritos / ações
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Upload direto do avatar a partir de arquivo
  const handleAvatarUpload = async (file: File) => {
    setIsUploadingAvatar(true);
    try {
      const res = await uploadImage(file);
      await updateProfile({ avatar_url: res.url });
      updateUser({ avatar_url: res.url });
      setProfileToast('Foto de perfil atualizada com sucesso!');
      setTimeout(() => setProfileToast(null), 3500);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setProfileToast(error?.message || 'Falha ao atualizar foto de perfil.');
      setTimeout(() => setProfileToast(null), 3500);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Salvar alterações de dados do cliente na Aside
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUsername.trim()) {
      showToast('O nome de usuário não pode ficar vazio.');
      return;
    }

    setIsSavingProfile(true);
    try {
      const payload = {
        username: formUsername.trim(),
        bio: formBio.trim() || null,
        roblox_user_id: formRobloxId.trim() || null,
        roblox_profile_url: formRobloxUrl.trim() || null,
        pix_key: formPixKey.trim() || null,
      };

      const res = await updateProfile(payload);
      updateUser(res.data || payload);
      setProfileToast('Dados atualizados com sucesso no sistema!');
      setTimeout(() => setProfileToast(null), 3500);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setProfileToast(error?.message || 'Erro ao salvar alterações no perfil.');
      setTimeout(() => setProfileToast(null), 3500);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const [searchFavorites, setSearchFavorites] = useState('');

  // Busca produtos do banco para montar os cards de favoritos
  useEffect(() => {
    let isMounted = true;

    getProducts({ limit: 100 })
      .then((res) => {
        if (isMounted) {
          setProducts(res.data.products || []);
        }
      })
      .catch(() => {
        // fallback silencioso
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingProducts(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const favoriteProducts = useMemo(() => {
    return products.filter((p) => favoriteIds.includes(p.item_id));
  }, [products, favoriteIds]);

  const filteredFavorites = useMemo(() => {
    if (!searchFavorites.trim()) return favoriteProducts;
    const term = searchFavorites.toLowerCase();
    return favoriteProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(term) ||
        (p.description && p.description.toLowerCase().includes(term))
    );
  }, [favoriteProducts, searchFavorites]);

  // Remover dos favoritos
  const removeFavorite = (productId: number) => {
    const updated = favoriteIds.filter((id) => id !== productId);
    setFavoriteIds(updated);
    setFavoritesCount(updated.length);
    localStorage.setItem('ugc_favorites_ids', JSON.stringify(updated));
    showToast('Item removido dos favoritos.');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-zinc-100 flex flex-col font-sans antialiased selection:bg-[#00a2ff]/20 transition-colors duration-200">
      <EcommerceNavbar hideSubnav={true} />

      <main className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 flex-1 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
          <Link
            href="/client/home"
            className="text-xs text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Catálogo do Mercado</span>
          </Link>
        </div>

        {/* Toast Notificação */}
        {(profileToast || toastMessage) && (
          <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 dark:bg-zinc-800 text-white border border-slate-700 shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{profileToast || toastMessage}</span>
          </div>
        )}

        {/* =========================================================================
         * LAYOUT PRINCIPAL: CONTEÚDO À ESQUERDA + ASIDE LATERAL DE DADOS ALTERÁVEIS
         * ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* COLUNA ESQUERDA: IDENTIFICAÇÃO, MÉTRICAS E FAVORITOS */}
          <div className="lg:col-span-8 space-y-6">

            {/* Card de Identificação do Usuário */}
            <div className="rounded-3xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c] p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
                <div className="relative group/avatar shrink-0">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-3xl font-extrabold shadow-md shrink-0 overflow-hidden ring-2 ring-white dark:ring-zinc-800">
                    {user?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveFileUrl(user.avatar_url)}
                        alt={user.username}
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    ) : (
                      <span>{user?.username?.[0]?.toUpperCase() || 'U'}</span>
                    )}
                  </div>

                  <label
                    className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-bold transition-opacity cursor-pointer ring-2 ring-white dark:ring-zinc-800"
                    title="Alterar foto de perfil por arquivo"
                  >
                    {isUploadingAvatar ? (
                      <Loader2 className="w-5 h-5 animate-spin mb-1 text-indigo-400" />
                    ) : (
                      <Camera className="w-5 h-5 mb-1" />
                    )}
                    <span>{isUploadingAvatar ? 'Enviando...' : 'Trocar Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingAvatar}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAvatarUpload(file);
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white truncate">
                      {user?.username || 'Usuário'}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${user?.role === 'creator'
                          ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                          : user?.role === 'admin'
                            ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                            : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                        }`}
                    >
                      {user?.role === 'creator'
                        ? 'Criador UGC / Vendedor'
                        : user?.role === 'admin'
                          ? 'Administrador'
                          : 'Cliente Comprador'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-zinc-400 flex items-center justify-center sm:justify-start gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span className="truncate">{user?.email || 'email@exemplo.com'}</span>
                  </p>

                  {user?.bio && (
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-2 italic">
                      &quot;{user.bio}&quot;
                    </p>
                  )}
                </div>

                {isCreatorOrAdmin && user?.user_id && (
                  <div className="shrink-0 pt-2 sm:pt-0">
                    <Link
                      href={`/client/vendedor/${user.user_id}`}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ver Vitrine Pública</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Cards de Métricas da Conta */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <Link
                  href="/client/pedidos"
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 transition-colors space-y-1 block shadow-xs"
                >
                  <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                    <span className="text-xs font-medium">Meus Pedidos Feitos</span>
                    <Receipt className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{ordersCount}</div>
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500">Compras registradas na loja</span>
                </Link>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-1 block shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                    <span className="text-xs font-medium">Itens Favoritos</span>
                    <Heart className="w-4 h-4 text-red-500 fill-red-500" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{favoritesCount}</div>
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500">Salvos na sua lista</span>
                </div>

                <Link
                  href="/client/carrinho"
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 transition-colors space-y-1 block shadow-xs"
                >
                  <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
                    <span className="text-xs font-medium">No Carrinho</span>
                    <ShoppingCart className="w-4 h-4 text-[#00a2ff]" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">{cartCount}</div>
                  <span className="text-[11px] text-slate-400 dark:text-zinc-500">Prontos para checkout</span>
                </Link>
              </div>
            </div>

            {/* SEÇÃO DE ITENS FAVORITOS INTEGRADA */}
            <div className="rounded-3xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c] p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-zinc-800 gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                  <span>Sua Lista de Favoritos ({filteredFavorites.length})</span>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Filtrar nesta lista de favoritos..."
                    value={searchFavorites}
                    onChange={(e) => setSearchFavorites(e.target.value)}
                    className="w-full h-9 pl-9 pr-8 bg-white dark:bg-[#181a24] hover:border-slate-300 dark:hover:border-zinc-700 focus:border-[#00a2ff] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-500 rounded-xl border border-slate-200 dark:border-zinc-800 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {isLoadingProducts ? (
                <div className="min-h-[180px] flex flex-col items-center justify-center text-slate-500 dark:text-zinc-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#00a2ff]" />
                  <span className="text-xs font-medium">Carregando itens favoritos...</span>
                </div>
              ) : filteredFavorites.length === 0 ? (
                <div className="min-h-[180px] flex flex-col items-center justify-center text-center p-6 space-y-3 rounded-2xl bg-slate-50 dark:bg-zinc-900/40 border border-slate-200 dark:border-zinc-800">
                  <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center shadow-inner">
                    <Heart className="w-6 h-6 fill-red-500/20" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Sua lista de favoritos está vazia
                  </h3>
                  <Link
                    href="/client/home"
                    className="h-9 px-4 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md shadow-[#00a2ff]/20 flex items-center gap-2"
                  >
                    <span>Explorar Mercado de Produtos</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {filteredFavorites.map((product) => (
                    <ProductCard
                      key={product.item_id}
                      product={product}
                      currentUserId={user?.user_id}
                      currentUsername={user?.username}
                      isFavorite={true}
                      onToggleFavorite={(id) => removeFavorite(id)}
                    />
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* =========================================================================
           * COLUNA DIREITA: ASIDE DE EDIÇÃO DOS DADOS DO CLIENTE
           * ========================================================================= */}
          <aside className="lg:col-span-4 sticky top-24 space-y-5">
            <div className="rounded-3xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#12141c] p-6 shadow-xs">
              <div className="flex items-center gap-2 pb-4 border-b border-slate-200 dark:border-zinc-800">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Alterar Dados da Conta
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Atualize seus dados pessoais e links
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4 text-xs">
                {/* Nome de Usuário */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
                    <span>Nome de Usuário</span>
                    <span className="text-[10px] text-slate-400 font-normal">Exibido na loja</span>
                  </label>
                  <input
                    type="text"
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    required
                    placeholder="Seu nome ou apelido"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#181a24] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Email (Apenas Leitura / Protegido) */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
                    <span>E-mail</span>
                    <span className="text-[10px] text-amber-500 font-medium">Vinculado ao login</span>
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900/80 text-slate-500 dark:text-zinc-500 cursor-not-allowed text-xs"
                  />
                </div>

                {/* Bio / Apresentação */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
                    <span>Bio / Apresentação</span>
                    <span className="text-[10px] text-slate-400 font-normal">Sobre você</span>
                  </label>
                  <textarea
                    rows={3}
                    value={formBio}
                    onChange={(e) => setFormBio(e.target.value)}
                    placeholder="Conte um pouco sobre suas criações ou o que busca..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#181a24] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                  />
                </div>

                {/* Roblox Username ou ID */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <LinkIcon className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Roblox ID ou Nome de Usuário</span>
                  </label>
                  <input
                    type="text"
                    value={formRobloxId}
                    onChange={(e) => setFormRobloxId(e.target.value)}
                    placeholder="Ex: PedroGamer123"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#181a24] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Link Perfil Roblox */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300">
                    Link do Perfil Roblox
                  </label>
                  <input
                    type="url"
                    value={formRobloxUrl}
                    onChange={(e) => setFormRobloxUrl(e.target.value)}
                    placeholder="https://www.roblox.com/users/..."
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#181a24] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Chave Pix para Reembolsos ou Pagamentos */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
                    <span>Chave PIX</span>
                    <span className="text-[10px] text-slate-400 font-normal">Para repasses</span>
                  </label>
                  <input
                    type="text"
                    value={formPixKey}
                    onChange={(e) => setFormPixKey(e.target.value)}
                    placeholder="CPF, Email, Telefone ou Aleatória"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#181a24] text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Botão de Salvar Alterações */}
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="w-full h-11 mt-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  {isSavingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Salvando alterações...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Salvar Informações</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Card Informativo de Segurança */}
            <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-[11px] text-slate-600 dark:text-zinc-400 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Privacidade & Segurança</span>
              </div>
              <p className="leading-relaxed">
                Suas alterações são sincronizadas imediatamente com a base de dados do marketplace e seus pedidos.
              </p>
            </div>
          </aside>

        </div>
      </main>
    </div>
  );
}
