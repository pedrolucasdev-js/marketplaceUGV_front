'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Boxes,
  Search,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Archive,
  ArrowUpDown,
  ExternalLink,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  Check,
  X,
  Copy,
  DollarSign,
  PackageCheck,
  PackageX,
  Clock,
  Filter,
  UploadCloud,
  FileCode2,
  Image as ImageIcon,
  Download,
  FolderPlus,
  Layers,
  Camera,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  ProductStatus,
  Category,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  uploadImage,
  uploadModel3D,
  resolveFileUrl,
  getDownload3DUrl,
  CreateProductPayload,
  UpdateProductPayload,
} from '@/lib/api';

// Robux Icon
export function RobuxIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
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

export const ASSET_TYPE_LABELS: Record<string, string> = {
  hat: 'Chapéu / Cabeça',
  shirt: 'Camisa / Tronco',
  pants: 'Calça / Pernas',
  accessory: 'Acessório / Costas',
  gear: 'Equipamento',
  other: 'Outro / Especial',
};

const STATUS_CONFIG: Record<
  ProductStatus,
  { label: string; bg: string; text: string; border: string; icon: React.ComponentType<{ className?: string }> }
> = {
  published: {
    label: 'Publicado (Disponível)',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
  },
  draft: {
    label: 'Rascunho (Pausado)',
    bg: 'bg-zinc-800',
    text: 'text-zinc-400',
    border: 'border-zinc-700',
    icon: Clock,
  },
  pending_review: {
    label: 'Em Revisão Roblox',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
    icon: AlertCircle,
  },
  rejected: {
    label: 'Rejeitado / Pendência',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
    icon: PackageX,
  },
  archived: {
    label: 'Arquivado (Fora)',
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
    icon: Archive,
  },
};

export default function AdminEstoquePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [assetTypeFilter, setAssetTypeFilter] = useState<string>('all');

  // Modais
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [quickPriceProduct, setQuickPriceProduct] = useState<Product | null>(null);
  const [newQuickPrice, setNewQuickPrice] = useState<string>('');

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carregar produtos e categorias do backend
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [resProd, resCat] = await Promise.all([
        getProducts({ limit: 100 }),
        getCategories(),
      ]);
      setProducts(resProd.data.products || []);
      setCategories(resCat.data || []);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Erro ao carregar estoque do banco de dados.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Alternar disponibilidade (publicado / rascunho) com 1 clique
  const handleToggleStatus = async (product: Product) => {
    const nextStatus: ProductStatus = product.status === 'published' ? 'draft' : 'published';
    try {
      const res = await updateProduct(product.item_id, { status: nextStatus });
      setProducts((prev) =>
        prev.map((p) => (p.item_id === product.item_id ? res.data : p))
      );
      showToast(
        nextStatus === 'published'
          ? `"${product.title}" agora está publicado e disponível no Mercado!`
          : `"${product.title}" foi pausado (Rascunho) com sucesso.`
      );
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao alterar status: ${error.message || 'Erro desconhecido'}`);
    }
  };

  // Exclusão de produto
  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Tem certeza que deseja excluir "${product.title}" do estoque?`)) {
      return;
    }
    try {
      await deleteProduct(product.item_id);
      setProducts((prev) => prev.filter((p) => p.item_id !== product.item_id));
      showToast(`Produto "${product.title}" removido do estoque.`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao excluir: ${error.message || 'Erro desconhecido'}`);
    }
  };

  // Salvar ajuste rápido de preço
  const handleSaveQuickPrice = async () => {
    if (!quickPriceProduct) return;
    const priceNum = parseFloat(newQuickPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Digite um valor válido maior que zero.');
      return;
    }

    try {
      const res = await updateProduct(quickPriceProduct.item_id, { price: priceNum });
      setProducts((prev) =>
        prev.map((p) => (p.item_id === quickPriceProduct.item_id ? res.data : p))
      );
      setQuickPriceProduct(null);
      showToast(`Preço de "${quickPriceProduct.title}" atualizado para ${priceNum} Robux!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao atualizar preço: ${error.message || 'Erro desconhecido'}`);
    }
  };

  // Filtragem e busca
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        search === '' ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        (p.roblox_asset_id && p.roblox_asset_id.toLowerCase().includes(search.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesAssetType = assetTypeFilter === 'all' || p.asset_type === assetTypeFilter;

      return matchesSearch && matchesStatus && matchesAssetType;
    });
  }, [products, search, statusFilter, assetTypeFilter]);

  // Métricas de estoque
  const metrics = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === 'published').length;
    const paused = products.filter((p) => p.status === 'draft').length;
    const review = products.filter((p) => p.status === 'pending_review').length;
    const with3D = products.filter((p) => Boolean(p.model_3d_url)).length;
    const totalRobuxValue = products.reduce((acc, p) => acc + Number(p.price || 0), 0);
    return { total, published, paused, review, with3D, totalRobuxValue };
  }, [products]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col bg-mesh-pattern">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900 border border-indigo-500/40 text-indigo-200 text-xs font-semibold shadow-2xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Header Superior */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white tracking-tight">Gestão de Estoque</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  UGC Roblox
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Link href="/admin/dashboard" className="hover:text-zinc-200 transition-colors">
                  Dashboard
                </Link>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <span className="text-indigo-400 font-medium">Controle de Produtos & Modelos 3D</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/categorias"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 flex items-center gap-1.5 transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Categorias</span>
            </Link>

            <Link
              href="/client/home"
              target="_blank"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 flex items-center gap-1.5 transition-colors"
              title="Abrir Loja Pública do Catálogo"
            >
              <ExternalLink className="w-4 h-4 text-zinc-400" />
              <span className="hidden sm:inline">Ver Loja</span>
            </Link>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Produto & 3D</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Banner Informativo */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold border border-indigo-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Itens com Arquivos 3D Roblox (.rbxm / .obj)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Estoque Geral & Modelos 3D para Download
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Gerencie seus produtos, anexe arquivos 3D do Roblox (.rbxm, .rbxmx, .obj, .fbx, .glb)
              para os compradores baixarem após a compra, ajuste preços e controle a visibilidade no Mercado.
            </p>
          </div>
        </div>

        {/* Alerta de Erro de Conexão */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 font-bold cursor-pointer"
            >
              Tentar Novamente
            </button>
          </div>
        )}

        {/* 4 Cards de Métricas */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">Total Itens</span>
              <span className="text-xl font-black text-white">{metrics.total}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">Publicados (No Ar)</span>
              <span className="text-xl font-black text-emerald-400">{metrics.published}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">Pausados (Rascunho)</span>
              <span className="text-xl font-black text-zinc-300">{metrics.paused}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">Com Modelo 3D</span>
              <span className="text-xl font-black text-cyan-300">{metrics.with3D}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center gap-3 col-span-2 lg:col-span-1">
            <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <RobuxIcon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-zinc-400 font-medium block">Valor em Robux</span>
              <span className="text-xl font-black text-amber-400">
                {metrics.totalRobuxValue.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="glass-card rounded-2xl p-4 border border-white/10 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por título, Asset ID ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#121217] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            {/* Filtro de Status */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-zinc-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#121217] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="all">Todos os Status</option>
                <option value="published">Publicados (Em Estoque)</option>
                <option value="draft">Rascunhos (Pausados)</option>
                <option value="pending_review">Em Análise</option>
                <option value="archived">Arquivados</option>
              </select>
            </div>

            {/* Filtro de Categoria */}
            <select
              value={assetTypeFilter}
              onChange={(e) => setAssetTypeFilter(e.target.value)}
              className="bg-[#121217] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">Todas Categorias</option>
              <option value="hat">Chapéus & Cabelos</option>
              <option value="shirt">Camisas</option>
              <option value="pants">Calças</option>
              <option value="accessory">Acessórios</option>
              <option value="gear">Equipamentos</option>
              <option value="other">Outros / 3D</option>
            </select>
          </div>
        </div>

        {/* Tabela de Estoque */}
        {isLoading ? (
          <div className="glass-card rounded-2xl p-12 border border-white/10 flex flex-col items-center justify-center text-zinc-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <span className="text-xs font-medium">Carregando itens de estoque...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 border border-white/10 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 flex items-center justify-center mx-auto">
              <Boxes className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white">Nenhum item encontrado no estoque</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Não encontramos nenhum produto que coincida com a busca ou filtros selecionados.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Cadastrar Novo Item
            </button>
          </div>
        ) : (
          <div className="glass-card rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#121217] text-zinc-400 border-b border-white/10 uppercase tracking-wider font-semibold text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Item & Miniatura</th>
                    <th className="py-3.5 px-4">Categoria / Tipo</th>
                    <th className="py-3.5 px-4">Modelo 3D Roblox</th>
                    <th className="py-3.5 px-4">Preço (Robux / BRL)</th>
                    <th className="py-3.5 px-4">Roblox Asset ID</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Visibilidade</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredProducts.map((product) => {
                    const statusCfg = STATUS_CONFIG[product.status] || STATUS_CONFIG.draft;
                    const StatusIcon = statusCfg.icon;
                    const isPublished = product.status === 'published';
                    const has3D = Boolean(product.model_3d_url);
                    const imageSrc = resolveFileUrl(product.thumbnail_url);

                    return (
                      <tr key={product.item_id} className="hover:bg-white/[0.02] transition-colors">
                        {/* Imagem + Título */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center p-1">
                              {imageSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imageSrc}
                                  alt={product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Boxes className="w-6 h-6 text-zinc-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-white block truncate max-w-xs" title={product.title}>
                                {product.title}
                              </span>
                              <span className="text-[10px] text-zinc-500 font-mono">
                                ID: #{product.item_id} • {new Date(product.created_at).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Tipo de Ativo / Categoria */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/5 border border-white/10 text-zinc-300">
                              {product.category?.name || ASSET_TYPE_LABELS[product.asset_type] || product.asset_type}
                            </span>
                            {product.category && (
                              <span className="block text-[10px] text-zinc-500 font-mono">
                                #{product.category.slug}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Modelo 3D Roblox */}
                        <td className="py-3.5 px-4">
                          {has3D ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-bold">
                                <FileCode2 className="w-3.5 h-3.5" />
                                <span>.{product.model_3d_format || 'rbxm'}</span>
                              </span>
                              <a
                                href={getDownload3DUrl(product.item_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors"
                                title={`Baixar modelo 3D (${product.model_3d_filename || 'arquivo.rbxm'})`}
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          ) : (
                            <span className="text-[11px] text-zinc-600 italic">Sem arquivo 3D</span>
                          )}
                        </td>

                        {/* Preço com botão de ajuste rápido */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 font-bold text-white">
                              <RobuxIcon className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{Number(product.price).toLocaleString('pt-BR')}</span>
                            </div>
                            <button
                              onClick={() => {
                                setQuickPriceProduct(product);
                                setNewQuickPrice(String(product.price));
                              }}
                              className="p-1 rounded text-zinc-500 hover:text-indigo-400 hover:bg-white/5 transition-colors cursor-pointer"
                              title="Ajustar Preço Rápido"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-[10px] text-zinc-500">
                            R$ {Number(product.price).toFixed(2)}
                          </span>
                        </td>

                        {/* Roblox Asset ID */}
                        <td className="py-3.5 px-4 font-mono text-zinc-400">
                          {product.roblox_asset_id ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[11px]">
                              <span>{product.roblox_asset_id}</span>
                            </span>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{statusCfg.label}</span>
                          </span>
                        </td>

                        {/* Botão de Toggle de Disponibilidade 1 Clique */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleToggleStatus(product)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isPublished
                                ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30'
                                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700'
                            }`}
                            title={
                              isPublished
                                ? 'Clique para pausar as vendas deste item'
                                : 'Clique para publicar este item no Marketplace'
                            }
                          >
                            {isPublished ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                <span>No Ar</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                                <span>Pausado</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Ações */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingProduct(product)}
                              className="p-1.5 rounded-lg text-indigo-400 hover:text-white hover:bg-indigo-500/10 transition-colors cursor-pointer"
                              title="Editar Produto Completo"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleDeleteProduct(product)}
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="Excluir Produto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Modal de Ajuste Rápido de Preço */}
      {quickPriceProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card rounded-2xl border border-white/10 max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-indigo-400" />
                <span>Ajustar Preço do Item</span>
              </h3>
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Produto: <strong className="text-white">{quickPriceProduct.title}</strong>
            </p>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Novo Preço (Robux) *
              </label>
              <div className="relative">
                <RobuxIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={newQuickPrice}
                  onChange={(e) => setNewQuickPrice(e.target.value)}
                  className="w-full bg-[#121217] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="px-3 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveQuickPrice}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Salvar Preço
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Criação / Cadastro de Produto com Imagem e 3D */}
      {isCreateOpen && (
        <ProductFormModal
          onClose={() => setIsCreateOpen(false)}
          onSuccess={(newProduct) => {
            setProducts((prev) => [newProduct, ...prev]);
            setIsCreateOpen(false);
            showToast(`"${newProduct.title}" cadastrado com sucesso no estoque!`);
          }}
        />
      )}

      {/* Modal de Alteração / Edição de Produto com Imagem e 3D */}
      {editingProduct && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSuccess={(updated) => {
            setProducts((prev) =>
              prev.map((p) => (p.item_id === updated.item_id ? updated : p))
            );
            setEditingProduct(null);
            showToast(`"${updated.title}" atualizado com sucesso!`);
          }}
        />
      )}
    </div>
  );
}

// =========================================================================
// Modal Form Unificado de Cadastro e Alteração de Produtos com Suporte 3D
// =========================================================================
export function ProductFormModal({
  product,
  onClose,
  onSuccess,
}: {
  product?: Product;
  onClose: () => void;
  onSuccess: (p: Product) => void;
}) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lista de Categorias vindas do banco
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(product?.category_id || null);

  // Dados básicos do produto
  const [title, setTitle] = useState(product?.title || '');
  const [description, setDescription] = useState(product?.description || '');
  const [price, setPrice] = useState(product ? String(product.price) : '150');
  const [assetType, setAssetType] = useState<AssetType>(product?.asset_type || 'hat');
  const [status, setStatus] = useState<ProductStatus>(product?.status || 'published');
  const [robloxAssetId, setRobloxAssetId] = useState(product?.roblox_asset_id || '');
  const [tags, setTags] = useState<string>(
    Array.isArray(product?.tags)
      ? product.tags.join(', ')
      : typeof product?.tags === 'string'
      ? product.tags
      : 'roblox, ugc, 3d'
  );

  // Imagem Principal / Miniatura do Produto
  const [thumbnailUrl, setThumbnailUrl] = useState(product?.thumbnail_url || product?.image_front_url || '');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);

  // Fotos Multi-Ângulo (Frente, Costas, Lado Esquerdo, Lado Direito)
  const [imageFrontUrl, setImageFrontUrl] = useState(product?.image_front_url || product?.thumbnail_url || '');
  const [imageBackUrl, setImageBackUrl] = useState(product?.image_back_url || '');
  const [imageLeftUrl, setImageLeftUrl] = useState(product?.image_left_url || '');
  const [imageRightUrl, setImageRightUrl] = useState(product?.image_right_url || '');
  const [uploadingAngle, setUploadingAngle] = useState<'front' | 'back' | 'left' | 'right' | null>(null);
  const [angleUploadError, setAngleUploadError] = useState<string | null>(null);

  // Objeto / Modelo 3D Roblox (.rbxm, .rbxmx, .obj, .fbx, .glb, .zip)
  const [model3DUrl, setModel3DUrl] = useState(product?.model_3d_url || '');
  const [model3DFilename, setModel3DFilename] = useState(product?.model_3d_filename || '');
  const [model3DFormat, setModel3DFormat] = useState(product?.model_3d_format || '');
  const [model3DFilesize, setModel3DFilesize] = useState<number | null>(product?.model_3d_filesize || null);
  const [isUploading3D, setIsUploading3D] = useState(false);
  const [model3DUploadError, setModel3DUploadError] = useState<string | null>(null);

  // Carrega categorias do banco de dados
  useEffect(() => {
    getCategories()
      .then((res) => {
        if (res.data) {
          setCategories(res.data);
          // Se for produto novo e houver categorias, seleciona a primeira
          if (!product?.category_id && res.data.length > 0) {
            setCategoryId(res.data[0].category_id);
            setAssetType(res.data[0].asset_type as AssetType);
          }
        }
      })
      .catch(() => {});
  }, [product]);

  // Ao selecionar uma categoria, ajusta automaticamente o asset_type sugerido
  const handleCategorySelect = (selectedIdStr: string) => {
    if (!selectedIdStr) {
      setCategoryId(null);
      return;
    }
    const catId = Number(selectedIdStr);
    setCategoryId(catId);

    const found = categories.find((c) => c.category_id === catId);
    if (found && found.asset_type) {
      setAssetType(found.asset_type as AssetType);
    }
  };

  // Upload de Imagem de Ângulo Específico (Frente, Costas, Esquerdo, Direito)
  const handleAngleUpload = async (angle: 'front' | 'back' | 'left' | 'right', file: File) => {
    setUploadingAngle(angle);
    setAngleUploadError(null);
    try {
      const res = await uploadImage(file);
      if (angle === 'front') {
        setImageFrontUrl(res.url);
        setThumbnailUrl(res.url);
      } else if (angle === 'back') {
        setImageBackUrl(res.url);
      } else if (angle === 'left') {
        setImageLeftUrl(res.url);
      } else if (angle === 'right') {
        setImageRightUrl(res.url);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setAngleUploadError(e.message || 'Falha ao enviar foto do ângulo selecionado.');
    } finally {
      setUploadingAngle(null);
    }
  };

  // Upload de Modelo 3D Roblox (.rbxm, .rbxmx, .obj, .fbx, .glb, .zip)
  const handle3DFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading3D(true);
    setModel3DUploadError(null);
    try {
      const res = await uploadModel3D(file);
      setModel3DUrl(res.url);
      setModel3DFilename(res.filename);
      setModel3DFormat(res.format);
      setModel3DFilesize(res.filesize);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setModel3DUploadError(e.message || 'Falha ao enviar modelo 3D Roblox.');
    } finally {
      setIsUploading3D(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const priceNum = parseFloat(price);
    if (!title.trim() || title.trim().length < 2) {
      setError('O título deve ter no mínimo 2 caracteres.');
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('O preço deve ser um valor numérico positivo.');
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedTags = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const mainThumb = imageFrontUrl.trim() || thumbnailUrl.trim() || null;

      if (product) {
        // Alteração / Edição de Produto Existente
        const payload: UpdateProductPayload = {
          title: title.trim(),
          description: description.trim() || null,
          price: priceNum,
          asset_type: assetType,
          category_id: categoryId,
          model_3d_url: model3DUrl || null,
          model_3d_filename: model3DFilename || null,
          model_3d_format: model3DFormat || null,
          model_3d_filesize: model3DFilesize || null,
          status,
          roblox_asset_id: robloxAssetId.trim() || null,
          thumbnail_url: mainThumb,
          image_front_url: imageFrontUrl.trim() || mainThumb,
          image_back_url: imageBackUrl.trim() || null,
          image_left_url: imageLeftUrl.trim() || null,
          image_right_url: imageRightUrl.trim() || null,
          tags: parsedTags,
          creator_id: product.creator_id || user?.user_id || null,
        };

        const res = await updateProduct(product.item_id, payload);
        onSuccess(res.data);
      } else {
        // Novo Cadastro de Produto
        const payload: CreateProductPayload = {
          title: title.trim(),
          description: description.trim() || null,
          price: priceNum,
          currency: 'BRL',
          asset_type: assetType,
          category_id: categoryId,
          model_3d_url: model3DUrl || null,
          model_3d_filename: model3DFilename || null,
          model_3d_format: model3DFormat || null,
          model_3d_filesize: model3DFilesize || null,
          status,
          roblox_asset_id: robloxAssetId.trim() || null,
          thumbnail_url: mainThumb,
          image_front_url: imageFrontUrl.trim() || mainThumb,
          image_back_url: imageBackUrl.trim() || null,
          image_left_url: imageLeftUrl.trim() || null,
          image_right_url: imageRightUrl.trim() || null,
          tags: parsedTags,
          creator_id: user?.user_id || null,
        };

        const res = await createProduct(payload);
        onSuccess(res.data);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || 'Erro ao salvar produto no banco.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="glass-card rounded-3xl border border-white/10 max-w-xl w-full p-6 space-y-5 relative shadow-2xl my-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1">
            <Boxes className="w-3 h-3" />
            <span>{product ? 'Editar Produto & 3D' : 'Novo Produto UGC & 3D'}</span>
          </div>
          <h3 className="text-xl font-bold text-white">
            {product ? 'Alterar Dados e Arquivos 3D' : 'Cadastrar Item no Estoque'}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Anexe imagem de miniatura e o arquivo do objeto 3D Roblox (.rbxm / .obj) para entrega aos clientes.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Título */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Título do Produto *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Espada Katana Celestial 3D"
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Categoria do Banco & Tipo de Ativo */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Categoria (Tabela do Banco) *
              </label>
              <select
                value={categoryId !== null ? String(categoryId) : ''}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {categories.length === 0 ? (
                  <option value="">Carregando categorias...</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat.category_id} value={cat.category_id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Tipo de Ativo Roblox *
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as AssetType)}
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="hat">Chapéu / Cabeça</option>
                <option value="shirt">Camisa / Tronco</option>
                <option value="pants">Calça / Pernas</option>
                <option value="accessory">Acessório / Armas</option>
                <option value="gear">Equipamento (Gear)</option>
                <option value="other">Outro / Modelo 3D</option>
              </select>
            </div>
          </div>

          {/* Preço e Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Preço (Robux / BRL) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150"
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Status no Catálogo
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="published">Publicado (Disponível na Loja)</option>
                <option value="draft">Rascunho (Pausado)</option>
                <option value="pending_review">Em Revisão Roblox</option>
                <option value="archived">Arquivado (Inativo)</option>
              </select>
            </div>
          </div>

          {/* =========================================================================
           * MULTI-ÂNGULO: FOTOS DO ITEM (FRENTE, COSTAS, LADO ESQUERDO, LADO DIREITO)
           * ========================================================================= */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-indigo-400" />
                  <span>Fotos do Item em 4 Ângulos (Catálogo 3D)</span>
                </label>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Adicione fotos de Frente, Costas, Lado Esquerdo e Lado Direito para rotação e visualização no catálogo.
                </p>
              </div>
            </div>

            {angleUploadError && (
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                {angleUploadError}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {[
                {
                  key: 'front' as const,
                  label: 'Frente (Capa)',
                  url: imageFrontUrl,
                  setUrl: (u: string) => {
                    setImageFrontUrl(u);
                    setThumbnailUrl(u);
                  },
                },
                {
                  key: 'back' as const,
                  label: 'Costas',
                  url: imageBackUrl,
                  setUrl: setImageBackUrl,
                },
                {
                  key: 'left' as const,
                  label: 'Lado Esquerdo',
                  url: imageLeftUrl,
                  setUrl: setImageLeftUrl,
                },
                {
                  key: 'right' as const,
                  label: 'Lado Direito',
                  url: imageRightUrl,
                  setUrl: setImageRightUrl,
                },
              ].map((cfg) => {
                const isUploadingThis = uploadingAngle === cfg.key;
                return (
                  <div
                    key={cfg.key}
                    className="rounded-xl border border-white/10 bg-zinc-900/80 p-2.5 flex flex-col space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-zinc-300">{cfg.label}</span>
                      {cfg.url && (
                        <button
                          type="button"
                          onClick={() => cfg.setUrl('')}
                          className="text-zinc-500 hover:text-red-400 text-[10px] cursor-pointer"
                        >
                          Remover
                        </button>
                      )}
                    </div>

                    {cfg.url ? (
                      <div className="w-full h-24 rounded-lg bg-black/40 border border-white/10 overflow-hidden flex items-center justify-center p-1 relative group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveFileUrl(cfg.url)}
                          alt={cfg.label}
                          className="w-full h-full object-contain"
                        />
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-emerald-500/80 text-[9px] font-bold text-white">
                          ✓
                        </span>
                      </div>
                    ) : (
                      <label className="w-full h-24 rounded-lg border-2 border-dashed border-white/15 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all flex flex-col items-center justify-center p-2 text-center cursor-pointer">
                        {isUploadingThis ? (
                          <div className="flex flex-col items-center gap-1 text-indigo-400">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-[10px]">Enviando...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-zinc-400 hover:text-zinc-200">
                            <UploadCloud className="w-5 h-5 text-zinc-400" />
                            <span className="text-[10px] font-medium leading-tight">
                              Anexar {cfg.label}
                            </span>
                            <span className="text-[9px] text-zinc-600">PNG / JPG</span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingAngle !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAngleUpload(cfg.key, file);
                          }}
                          className="hidden"
                        />
                      </label>
                    )}

                    <input
                      type="text"
                      value={cfg.url}
                      onChange={(e) => cfg.setUrl(e.target.value)}
                      placeholder="Ou cole URL..."
                      className="w-full bg-[#121217] border border-white/5 rounded-lg px-2 py-1 text-[10px] text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* =========================================================================
           * CAMPO DE UPLOAD: MODELO 3D ROBLOX (.rbxm, .rbxmx, .obj, .fbx, .glb, .zip)
           * ========================================================================= */}
          <div className="p-3.5 rounded-2xl bg-emerald-500/[0.03] border border-emerald-500/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-emerald-400" />
                <span>Arquivo do Objeto 3D Roblox (.rbxm, .obj, .fbx, .zip)</span>
              </label>
              {model3DUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setModel3DUrl('');
                    setModel3DFilename('');
                    setModel3DFormat('');
                    setModel3DFilesize(null);
                  }}
                  className="text-[11px] text-zinc-400 hover:text-red-400 cursor-pointer"
                >
                  Remover
                </button>
              )}
            </div>

            <p className="text-[11px] text-zinc-400">
              Este arquivo 3D ficará disponível para download imediato do comprador na tela de pedidos.
            </p>

            {model3DUrl ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-emerald-500/30">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 font-mono font-bold text-xs uppercase">
                    .{model3DFormat || '3D'}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-white font-bold block truncate">
                      {model3DFilename || 'modelo_roblox.rbxm'}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono">
                      ✓ Pronto para download {model3DFilesize ? `• ${(model3DFilesize / 1024).toFixed(1)} KB` : ''}
                    </span>
                  </div>
                </div>

                <a
                  href={resolveFileUrl(model3DUrl)}
                  download={model3DFilename || 'modelo.rbxm'}
                  className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 transition-colors shrink-0"
                  title="Testar download do arquivo"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div>
                <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-emerald-500/30 rounded-xl hover:border-emerald-500 hover:bg-emerald-500/5 transition-all cursor-pointer">
                  {isUploading3D ? (
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Enviando arquivo 3D Roblox...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-2 text-center">
                      <UploadCloud className="w-6 h-6 text-emerald-400 mb-1" />
                      <p className="text-xs text-zinc-200 font-semibold">
                        Clique para anexar o Objeto 3D do Roblox
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        Formatos aceitos: .rbxm, .rbxmx, .obj, .fbx, .glb, .zip (até 100MB)
                      </p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".rbxm,.rbxmx,.obj,.fbx,.glb,.gltf,.zip,.blend"
                    disabled={isUploading3D}
                    onChange={handle3DFileChange}
                    className="hidden"
                  />
                </label>
                {model3DUploadError && (
                  <p className="text-[11px] text-red-400 mt-1">{model3DUploadError}</p>
                )}
              </div>
            )}
          </div>

          {/* Roblox Asset ID */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Roblox Asset ID (Opcional - ID no catálogo da Roblox)
            </label>
            <input
              type="text"
              value={robloxAssetId}
              onChange={(e) => setRobloxAssetId(e.target.value)}
              placeholder="Ex: 1839201948"
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white font-mono placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Descrição */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Descrição do Item
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o item 3D, rigging, polígonos e instruções para os compradores no Roblox Studio..."
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Tags (Separadas por vírgula)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="roblox, ugc, anime, espada, 3d"
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Botões do Rodapé */}
          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting || isUploadingImage || isUploading3D}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage || isUploading3D}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando Produto...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{product ? 'Salvar Alterações' : 'Cadastrar no Estoque'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
