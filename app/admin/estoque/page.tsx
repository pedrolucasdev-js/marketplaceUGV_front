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
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import { generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';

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
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: CheckCircle2,
  },
  draft: {
    label: 'Rascunho (Pausado)',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    icon: Clock,
  },
  pending_review: {
    label: 'Em Revisão Roblox',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: AlertCircle,
  },
  rejected: {
    label: 'Rejeitado / Pendência',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    icon: PackageX,
  },
  archived: {
    label: 'Arquivado (Fora)',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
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
      showToast(`Preço de "${quickPriceProduct.title}" atualizado para ${formatBRL(priceNum)} (≈ ${formatRobux(brlToRobux(priceNum))})!`);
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
    const totalBRLValue = products.reduce((acc, p) => acc + Number(p.price || 0), 0);
    const totalRobuxValue = brlToRobux(totalBRLValue);
    return { total, published, paused, review, with3D, totalBRLValue, totalRobuxValue };
  }, [products]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans antialiased">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-xl bg-white border border-indigo-200 text-indigo-900 text-xs font-semibold shadow-xl flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Header Superior */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight">Gestão de Estoque</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Link href="/admin/dashboard" className="hover:text-slate-900 transition-colors">
                  Dashboard
                </Link>
                <ChevronRight className="w-3 h-3 text-slate-400" />
                <span className="text-indigo-600 font-medium">Controle de Produtos & Modelos 3D</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/categorias"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <FolderPlus className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">Categorias</span>
            </Link>

            <Link
              href="/client/home"
              target="_blank"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition-colors shadow-xs"
              title="Abrir Loja Pública do Catálogo"
            >
              <ExternalLink className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Ver Loja</span>
            </Link>

            <Link
              href="/admin/produtos"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Tela de Cadastro & Edição</span>
            </Link>
          </div>
        </div>
      </header>
      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">


        <div className="rounded-3xl p-6 sm:p-8 border border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-white to-purple-50/40 shadow-xs relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Estoque Geral & Modelos 3D para Download
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Gerencie seus produtos, anexe arquivos 3D do Roblox (.rbxm, .rbxmx, .obj, .fbx, .glb)
              para os compradores baixarem após a compra, ajuste preços e controle a visibilidade no Mercado.
            </p>
          </div>
        </div>

        {/* Alerta de Erro de Conexão */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={loadData}
              className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-bold cursor-pointer transition-colors"
            >
              Tentar Novamente
            </button>
          </div>
        )}

        {/* 5 Cards de Métricas */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Total Itens</span>
              <span className="text-xl font-black text-slate-900">{metrics.total}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Publicados (No Ar)</span>
              <span className="text-xl font-black text-emerald-600">{metrics.published}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Pausados (Rascunho)</span>
              <span className="text-xl font-black text-slate-700">{metrics.paused}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Com Modelo 3D</span>
              <span className="text-xl font-black text-cyan-700">{metrics.with3D}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center gap-3 col-span-2 lg:col-span-1">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 font-medium block">Valor em Catálogo (R$)</span>
              <span className="text-xl font-black text-emerald-600">
                {formatBRL(metrics.totalBRLValue)}
              </span>
              <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                ≈ {formatRobux(metrics.totalRobuxValue)}
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por título, Asset ID ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            {/* Filtro de Status */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-colors"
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
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer transition-colors"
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
          <div className="bg-white rounded-2xl p-12 border border-slate-200 shadow-xs flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <span className="text-xs font-medium">Carregando itens de estoque...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 shadow-xs text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <Boxes className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Nenhum item encontrado no estoque</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Não encontramos nenhum produto que coincida com a busca ou filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase tracking-wider font-semibold text-[11px]">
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
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((product) => {
                    const statusCfg = STATUS_CONFIG[product.status] || STATUS_CONFIG.draft;
                    const StatusIcon = statusCfg.icon;
                    const isPublished = product.status === 'published';
                    const has3D = Boolean(product.model_3d_url);
                    const imageSrc = resolveFileUrl(
                      product.thumbnail_url ||
                      product.image_front_url ||
                      (Array.isArray(product.preview_images) ? product.preview_images[0] : null)
                    );

                    return (
                      <tr key={product.item_id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Imagem + Título */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                              {imageSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imageSrc}
                                  alt={product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <Boxes className="w-6 h-6 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 block truncate max-w-xs" title={product.title}>
                                {product.title}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                ID: #{product.item_id} • {new Date(product.created_at).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Tipo de Ativo / Categoria */}
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 border border-slate-200 text-slate-700">
                              {product.category?.name || ASSET_TYPE_LABELS[product.asset_type] || product.asset_type}
                            </span>
                            {product.category && (
                              <span className="block text-[10px] text-slate-400 font-mono">
                                #{product.category.slug}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Modelo 3D Roblox */}
                        <td className="py-3.5 px-4">
                          {has3D ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-bold">
                                <FileCode2 className="w-3.5 h-3.5" />
                                <span>.{product.model_3d_format || 'rbxm'}</span>
                              </span>
                              <a
                                href={getDownload3DUrl(product.item_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                                title={`Baixar modelo 3D (${product.model_3d_filename || 'arquivo.rbxm'})`}
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Sem arquivo 3D</span>
                          )}
                        </td>

                        {/* Preço com botão de ajuste rápido */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {formatBRL(product.price)}
                            </span>
                            <button
                              onClick={() => {
                                setQuickPriceProduct(product);
                                setNewQuickPrice(String(product.price));
                              }}
                              className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Ajustar Preço Rápido"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <RobuxIcon className="w-2.5 h-2.5 text-slate-400" />
                            <span>≈ {formatRobux(brlToRobux(product.price))}</span>
                          </span>
                        </td>

                        {/* Roblox Asset ID */}
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {product.roblox_asset_id ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] text-slate-700">
                              <span>{product.roblox_asset_id}</span>
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${isPublished
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                              }`}
                            title={
                              isPublished
                                ? 'Clique para pausar as vendas deste item'
                                : 'Clique para publicar este item no Marketplace'
                            }
                          >
                            {isPublished ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                                <span>No Ar</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                                <span>Pausado</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* Ações */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/admin/produtos?codigo=${product.item_id}`}
                              className="p-1.5 rounded-lg text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Alterar na Tela de Cadastro de Produtos"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>

                            <button
                              onClick={() => handleDeleteProduct(product)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-indigo-600" />
                <span>Ajustar Preço do Item</span>
              </h3>
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Produto: <strong className="text-slate-900">{quickPriceProduct.title}</strong>
            </p>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Novo Preço em Reais (R$) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-600">
                  R$
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={newQuickPrice}
                  onChange={(e) => setNewQuickPrice(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white font-mono"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                ≈ {formatRobux(brlToRobux(newQuickPrice))} (Taxa: R$ 1,00 = 20 Robux)
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveQuickPrice}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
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
  const [isGenerating3DThumb, setIsGenerating3DThumb] = useState(false);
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
      .catch(() => { });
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

  // Renderiza a thumbnail 3D estática estilo Roblox a partir do modelo enviado
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) return;

    try {
      setIsGenerating3DThumb(true);
      setModel3DUploadError(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat);
      const file = new File([blob], `thumb_3d_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      if (!imageFrontUrl) {
        setImageFrontUrl(res.url);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setModel3DUploadError(e.message || 'Falha ao gerar miniatura 3D.');
    } finally {
      setIsGenerating3DThumb(false);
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

      // Gera automaticamente a miniatura 3D estilo Roblox
      handleGenerate3DThumbnail(res.url, res.format);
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
    <></>
  );
}
