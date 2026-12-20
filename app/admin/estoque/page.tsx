'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { AdminPage, AdminPageHeader, adminButton } from '@/components/admin/admin-page';
import { useRouter } from 'next/navigation';
import { TbBoxMultiple, TbSearch, TbPlus, TbPencil, TbTrash, TbCircleCheck, TbAlertCircle, TbArchive, TbArrowsSort, TbExternalLink, TbChevronRight, TbEye, TbEyeOff, TbCheck, TbX, TbCopy, TbCurrencyDollar, TbPackageImport, TbPackageOff, TbClock, TbFilter, TbCloudUpload, TbFileCode2, TbPhoto as ImageIcon, TbDownload, TbFolderPlus, TbStack2, TbCamera } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  AssetType,
  ProductStatus,
  Category,
  listMyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  uploadImage,
  uploadModel3D,
  resolveFileUrl,
  downloadProductFile,
  CreateProductPayload,
  UpdateProductPayload,
  categoryLabel,
} from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';
import { useConfirmDelete } from '@/components/ui/confirm-delete-modal';
import { SensitiveValue } from '@/components/hide-values';
import { BrandLogo } from '@/components/brand/brand-logo';

const ASSET_TYPE_LABELS: Record<string, string> = {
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
    icon: TbCircleCheck,
  },
  draft: {
    label: 'Rascunho (Pausado)',
    bg: 'bg-muted',
    text: 'text-muted-foreground',
    border: 'border-border',
    icon: TbClock,
  },
  pending_review: {
    label: 'Em Revisão',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: TbAlertCircle,
  },
  rejected: {
    label: 'Rejeitado / Pendência',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    icon: TbPackageOff,
  },
  archived: {
    label: 'Arquivado (Fora)',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    icon: TbArchive,
  },
  reserved: { label: 'Reservado para pagamento', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', icon: TbClock },
  sold: { label: 'Indisponível (Vendido)', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', icon: TbPackageOff },
};

export default function AdminEstoquePage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading || !isAuthenticated || !user?.user_id) return null;

  return <SellerInventory key={user.user_id} />;
}

function SellerInventory() {
  const router = useRouter();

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
  const loadData = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [resProd, resCat] = await Promise.all([
        listMyProducts({ signal }),
        getCategories(),
      ]);
      if (signal?.aborted) return;
      setProducts(resProd);
      setCategories(resCat.data || []);
    } catch (err: unknown) {
      if (signal?.aborted) return;
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Erro ao carregar estoque do banco de dados.');
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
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

  // Hook universal de confirmação de exclusão
  const { confirmDelete, ConfirmDeleteDialog } = useConfirmDelete();


  const handleDeleteProduct = (product: Product) => {
    
    confirmDelete({
      title: 'Excluir Produto do Estoque',
      itemName: product.title,
      itemType: 'Produto',
      itemDetails: (
        <div className="flex items-center gap-2 mt-1">
          <span className="font-mono text-xs bg-muted dark:bg-zinc-800 px-1.5 py-0.5 rounded text-foreground dark:text-zinc-300 font-semibold">
            Código: #{product.item_id}
          </span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-emerald-600 font-semibold">
            {formatBRL(product.price)}
          </span>
        </div>
      ),
      description: `Tem certeza que deseja excluir "${product.title}" do estoque? Caso não possua pedidos vinculados, a exclusão será definitiva.`,
      confirmText: 'Sim, Excluir Produto',
      onConfirm: async () => {
        const res = await deleteProduct(product.item_id);
        setProducts((prev) => prev.filter((p) => p.item_id !== product.item_id));
        showToast(res.message || `Produto "${product.title}" removido com sucesso.`);
      },
    });

  };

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
      showToast(`Preço de "${quickPriceProduct.title}" atualizado para ${formatBRL(priceNum)}!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao atualizar preço: ${error.message || 'Erro desconhecido'}`);
    }
  };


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


  const metrics = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === 'published').length;
    const paused = products.filter((p) => p.status === 'draft').length;
    const review = products.filter((p) => p.status === 'pending_review').length;
    const with3D = products.filter((p) => Boolean(p.model_3d_url)).length;
    const totalBRLValue = products.reduce((acc, p) => acc + Number(p.price || 0), 0);
    return { total, published, paused, review, with3D, totalBRLValue };
  }, [products]);

  return (
    <div className="text-foreground">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-900 text-xs font-semibold shadow-xl flex items-center gap-2">
            <TbCheck className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <AdminPage>
        <AdminPageHeader
          title="Estoque"
          description="Gerencie seus produtos, anexe arquivos 3D (.glb, .gltf, .obj, .fbx, .zip) para download após a compra, ajuste preços e controle a visibilidade no mercado."
          actions={
            <>
              <Link href="/admin/categorias" className={adminButton.secondary}>
                <TbFolderPlus aria-hidden="true" className="size-3.5" />
                Categorias
              </Link>
              <Link href="/client/home" target="_blank" className={adminButton.secondary} title="Abrir loja pública">
                <TbExternalLink aria-hidden="true" className="size-3.5" />
                Ver loja
              </Link>
              <Link href="/admin/produtos" className={adminButton.primary}>
                <TbPlus aria-hidden="true" className="size-3.5" />
                Cadastrar produto
              </Link>
            </>
          }
        />


        {/* Alerta de Erro de Conexão */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TbAlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => void loadData()}
              className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-semibold cursor-pointer transition-colors"
            >
              Tentar Novamente
            </button>
          </div>
        )}

        {/* 5 Cards de Métricas */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <TbBoxMultiple className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground font-medium block">Total Itens</span>
              <span className="text-xl font-semibold text-foreground">{metrics.total}</span>
            </div>
          </div>

          <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <TbCircleCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground font-medium block">Publicados (No Ar)</span>
              <span className="text-xl font-semibold text-emerald-600">{metrics.published}</span>
            </div>
          </div>

          <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-muted border border-border text-muted-foreground flex items-center justify-center shrink-0">
              <TbClock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground font-medium block">Pausados (Rascunho)</span>
              <span className="text-xl font-semibold text-foreground">{metrics.paused}</span>
            </div>
          </div>

          <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-50 border border-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
              <TbFileCode2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground font-medium block">Com Modelo 3D</span>
              <span className="text-xl font-semibold text-cyan-700">{metrics.with3D}</span>
            </div>
          </div>

          <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex items-center gap-3 col-span-2 lg:col-span-1">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <TbCurrencyDollar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-muted-foreground font-medium block">Valor em Catálogo (R$)</span>
              <span className="text-xl font-semibold text-emerald-600">
                <SensitiveValue>{formatBRL(metrics.totalBRLValue)}</SensitiveValue>
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="relative w-full md:max-w-md">
            <TbSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por título, ID ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-muted/50 border border-border rounded-lg pl-10 pr-4 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <TbX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            {/* Filtro de Status */}
            <div className="flex items-center gap-1.5">
              <TbFilter className="w-3.5 h-3.5 text-muted-foreground" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card cursor-pointer transition-colors"
              >
                <option value="all">Todos os Status</option>
                <option value="published">Publicados (Em Estoque)</option>
                <option value="draft">Rascunhos (Pausados)</option>
                <option value="pending_review">Em Análise</option>
                <option value="archived">Arquivados</option>
                <option value="reserved">Reservados</option>
                <option value="sold">Vendidos</option>
              </select>
            </div>

            {/* Filtro de Categoria */}
            <select
              value={assetTypeFilter}
              onChange={(e) => setAssetTypeFilter(e.target.value)}
              className="bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card cursor-pointer transition-colors"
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
          <div className="bg-card rounded-xl p-12 border border-border shadow-xs flex flex-col items-center justify-center text-muted-foreground gap-3">
            <BrandLogo size={56} />
            <span className="text-xs font-medium">Carregando itens de estoque...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-card rounded-xl p-12 border border-border shadow-xs text-center space-y-3">
            <div className="w-14 h-14 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <TbBoxMultiple className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-foreground">Nenhum item encontrado no estoque</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Não encontramos nenhum produto que coincida com a busca ou filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 text-muted-foreground border-b border-border font-semibold text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Item & Miniatura</th>
                    <th className="py-3.5 px-4">Categoria / Tipo</th>
                    <th className="py-3.5 px-4">Modelo 3D</th>
                    <th className="py-3.5 px-4">Preço (BRL)</th>
                    <th className="py-3.5 px-4">ID do Item</th>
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
                      <tr key={product.item_id} className="hover:bg-muted/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center p-1">
                              {imageSrc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imageSrc}
                                  alt={product.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <TbBoxMultiple className="w-6 h-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-foreground block truncate max-w-xs" title={product.title}>
                                {product.title}
                              </span>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                ID: #{product.item_id} • {new Date(product.created_at).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted border border-border text-foreground">
                              {categoryLabel(product.category) || ASSET_TYPE_LABELS[product.asset_type] || product.asset_type}
                            </span>
                            {product.category && (
                              <span className="block text-[10px] text-muted-foreground font-mono">
                                #{product.category.slug}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {has3D ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono text-[11px] font-semibold">
                                <TbFileCode2 className="w-3.5 h-3.5" />
                                <span>.{product.model_3d_format || 'rbxm'}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => void downloadProductFile(product.item_id).catch(error =>
                                  showToast(error instanceof Error ? error.message : 'Não foi possível baixar o modelo.'))}
                                className="p-1.5 rounded-lg bg-muted hover:bg-slate-200 text-foreground transition-colors"
                                title={`Baixar modelo 3D (${product.model_3d_filename || 'arquivo.rbxm'})`}
                              >
                                <TbDownload className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground italic">Sem arquivo 3D</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {formatBRL(product.price)}
                            </span>
                            <button
                              onClick={() => {
                                setQuickPriceProduct(product);
                                setNewQuickPrice(String(product.price));
                              }}
                              className="p-1 rounded text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Ajustar Preço Rápido"
                            >
                              <TbPencil className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-muted-foreground">
                          {product.roblox_asset_id ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted border border-border text-[11px] text-foreground">
                              <span>{product.roblox_asset_id}</span>
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            <StatusIcon className="w-3 h-3" />
                            <span>{statusCfg.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleToggleStatus(product)}
                            disabled={product.status === 'reserved'}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${isPublished
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              : 'bg-muted text-muted-foreground hover:bg-slate-200 border border-border'
                              }`}
                            title={
                              isPublished
                                ? 'Clique para pausar as vendas deste item'
                                : 'Clique para publicar este item no Marketplace'
                            }
                          >
                            {isPublished ? (
                              <>
                                <TbEye className="w-3.5 h-3.5 text-emerald-600" />
                                <span>No Ar</span>
                              </>
                            ) : (
                              <>
                                <TbEyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>Pausado</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/admin/produtos?codigo=${product.item_id}`}
                              className="p-1.5 rounded-lg text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 transition-colors cursor-pointer"
                              title="Alterar na Tela de Cadastro de Produtos"
                            >
                              <TbPencil className="w-4 h-4" />
                            </Link>

                            <button
                              onClick={() => handleDeleteProduct(product)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Excluir Produto"
                            >
                              <TbTrash className="w-4 h-4" />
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
      </AdminPage>

      {/* Modal de Ajuste Rápido de Preço */}
      {quickPriceProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-border max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <TbCurrencyDollar className="w-4 h-4 text-indigo-600" />
                <span>Ajustar Preço do Item</span>
              </h3>
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <TbX className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Produto: <strong className="text-foreground">{quickPriceProduct.title}</strong>
            </p>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">
                Novo Preço em Reais (R$) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-emerald-600">
                  R$
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={newQuickPrice}
                  onChange={(e) => setNewQuickPrice(e.target.value)}
                  className="w-full bg-muted/50 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground focus:outline-none focus:border-ring focus:bg-card font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setQuickPriceProduct(null)}
                className="px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveQuickPrice}
                className="px-4 py-1.5 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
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

      {/* Modal Universal de Confirmação de Exclusão */}
      <ConfirmDeleteDialog />
    </div>
  );
}

// =========================================================================
// Modal Form Unificado de Cadastro e Alteração de Produtos com Suporte 3D
// =========================================================================
function ProductFormModal({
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
        : '3d, digital, asset'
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

  // Objeto / Modelo 3D Digital (.glb, .gltf, .obj, .fbx, .zip)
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
          const firstRoot = res.data.find((c) => !c.parent_id && c.status === 'active');
          if (!product?.category_id && firstRoot) {
            setCategoryId(firstRoot.category_id);
            setAssetType(firstRoot.asset_type as AssetType);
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

  // Renderiza a thumbnail 3D estática a partir do modelo enviado
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) return;

    try {
      setIsGenerating3DThumb(true);
      setModel3DUploadError(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat, { files: product?.model_3d_files ?? undefined, productId: product?.item_id });
      const file = new File([blob], `thumb_3d_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      setImageFrontUrl(current => !current || current === thumbnailUrl ? res.url : current);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setModel3DUploadError(e.message || 'Falha ao gerar miniatura 3D.');
    } finally {
      setIsGenerating3DThumb(false);
    }
  };

  // Upload de Modelo 3D Digital (.glb, .gltf, .obj, .fbx, .zip)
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

      // Gera automaticamente a miniatura 3D
      handleGenerate3DThumbnail(res.url, res.format);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setModel3DUploadError(e.message || 'Falha ao enviar modelo 3D.');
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
