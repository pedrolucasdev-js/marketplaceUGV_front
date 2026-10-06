'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Tags,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  X,
  Search,
  Layers,
  Crown,
  Shirt,
  Sparkles,
  Wrench,
  HelpCircle,
  ArrowLeft,
  ChevronRight,
  Package,
  Check,
  Tag,
  Loader2,
  AlertCircle,
  Boxes,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Category,
  AssetType,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/lib/api';

const ASSET_TYPE_ICONS: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  hat: { label: 'Chapéu / Cabeça', icon: Crown },
  shirt: { label: 'Camisa / Tronco', icon: Shirt },
  pants: { label: 'Calça / Pernas', icon: Sparkles },
  accessory: { label: 'Acessório / Armas', icon: Tag },
  gear: { label: 'Equipamento', icon: Wrench },
  other: { label: 'Outro / Especial', icon: HelpCircle },
};

export default function AdminCategoriasPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carrega categorias diretamente do banco de dados SQL Server
  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await getCategories();
      setCategories(res.data || []);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Erro ao carregar categorias do banco de dados.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Filtragem
  const filteredCategories = useMemo(() => {
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.slug.toLowerCase().includes(search.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
    );
  }, [categories, search]);

  // Estatísticas
  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.status === 'active').length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [categories]);

  // Alternar status da categoria no banco
  const toggleStatus = async (cat: Category) => {
    const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await updateCategory(cat.category_id, { status: nextStatus });
      setCategories((prev) =>
        prev.map((c) => (c.category_id === cat.category_id ? res.data : c))
      );
      showToast(
        nextStatus === 'active'
          ? `Categoria "${cat.name}" ativada!`
          : `Categoria "${cat.name}" desativada temporariamente.`
      );
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao alterar status: ${error.message || 'Erro desconhecido'}`);
    }
  };

  // Excluir categoria no banco
  const handleDelete = async (cat: Category) => {
    if (confirm(`Tem certeza que deseja excluir a categoria "${cat.name}" do banco de dados?`)) {
      try {
        await deleteCategory(cat.category_id);
        setCategories((prev) => prev.filter((c) => c.category_id !== cat.category_id));
        showToast(`Categoria "${cat.name}" removida com sucesso.`);
      } catch (err: unknown) {
        const error = err as { message?: string };
        alert(`Erro ao excluir categoria: ${error.message || 'Erro desconhecido'}`);
      }
    }
  };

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

      {/* Top Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white tracking-tight">Tabela de Categorias</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  SQL Server
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                <Link href="/admin/dashboard" className="hover:text-zinc-200 transition-colors">
                  Dashboard
                </Link>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <Link href="/admin/estoque" className="hover:text-zinc-200 transition-colors">
                  Estoque
                </Link>
                <ChevronRight className="w-3 h-3 text-zinc-600" />
                <span className="text-indigo-400 font-medium">Gestão de Categorias</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/estoque"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 flex items-center gap-1.5 transition-colors"
            >
              <Boxes className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Ver Estoque</span>
            </Link>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Categoria</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Banner Informativo */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 relative overflow-hidden">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Categorias do Catálogo UGC & Roblox
          </h1>
          <p className="mt-2 text-zinc-400 text-xs sm:text-sm max-w-3xl leading-relaxed">
            As categorias criadas aqui são salvas na tabela <code className="text-indigo-400 font-mono">categories</code> do banco
            e aparecem no formulário de produtos para os criadores anexarem seus modelos 3D (.rbxm, .obj).
          </p>
        </div>

        {/* Alerta de Erro */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={loadCategories}
              className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 font-bold cursor-pointer"
            >
              Recarregar
            </button>
          </div>
        )}

        {/* Métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-zinc-400 font-medium block">Total de Categorias</span>
              <span className="text-2xl font-black text-white">{stats.total}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-zinc-400 font-medium block">Categorias Ativas</span>
              <span className="text-2xl font-black text-emerald-400">{stats.active}</span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-white/10 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-400 flex items-center justify-center shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-zinc-400 font-medium block">Inativas / Ocultas</span>
              <span className="text-2xl font-black text-zinc-300">{stats.inactive}</span>
            </div>
          </div>
        </div>

        {/* Barra de Busca */}
        <div className="glass-card rounded-2xl p-4 border border-white/10 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar categoria por nome, slug ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#121217] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <span className="text-xs text-zinc-400 font-medium">
            Exibindo <strong>{filteredCategories.length}</strong> de {categories.length} categorias
          </span>
        </div>

        {/* Tabela de Categorias */}
        {isLoading ? (
          <div className="glass-card rounded-2xl p-12 border border-white/10 flex flex-col items-center justify-center text-zinc-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <span className="text-xs font-medium">Carregando categorias do banco...</span>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 border border-white/10 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 flex items-center justify-center mx-auto">
              <Tags className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white">Nenhuma categoria encontrada</h3>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Nenhuma categoria coincide com a sua busca ou ainda não foram criadas no banco de dados.
            </p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Criar Nova Categoria
            </button>
          </div>
        ) : (
          <div className="glass-card rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#121217] text-zinc-400 border-b border-white/10 uppercase tracking-wider font-semibold text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Nome & Slug</th>
                    <th className="py-3.5 px-4">Tipo de Ativo</th>
                    <th className="py-3.5 px-4">Descrição</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Produtos Vinculados</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredCategories.map((cat) => {
                    const typeConfig = ASSET_TYPE_ICONS[cat.asset_type] || ASSET_TYPE_ICONS.other;
                    const IconComponent = typeConfig.icon;
                    const isActive = cat.status === 'active';

                    return (
                      <tr key={cat.category_id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center text-indigo-400 shrink-0">
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="font-bold text-white block">{cat.name}</span>
                              <span className="text-[11px] text-zinc-500 font-mono">
                                /{cat.slug}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/5 border border-white/10 text-zinc-300">
                            <IconComponent className="w-3 h-3 text-indigo-400" />
                            <span>{typeConfig.label}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs text-zinc-400 text-xs">
                          <p className="truncate" title={cat.description || 'Sem descrição'}>
                            {cat.description || '—'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            onClick={() => toggleStatus(cat)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700'
                            }`}
                            title="Clique para alternar status"
                          >
                            {isActive ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                <span>Ativa</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 text-zinc-400" />
                                <span>Inativa</span>
                              </>
                            )}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 font-bold text-xs">
                            {cat.products_count ?? 0}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingCategory(cat)}
                              className="p-1.5 rounded-lg text-indigo-400 hover:text-white hover:bg-indigo-500/10 transition-colors cursor-pointer"
                              title="Editar Categoria"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleDelete(cat)}
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="Excluir Categoria"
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

      {/* Modal de Criação */}
      {isCreateModalOpen && (
        <CategoryFormModal
          onClose={() => setIsCreateModalOpen(false)}
          onSuccess={(newCat) => {
            setCategories((prev) => [newCat, ...prev]);
            setIsCreateModalOpen(false);
            showToast(`Categoria "${newCat.name}" criada com sucesso no banco!`);
          }}
        />
      )}

      {/* Modal de Edição */}
      {editingCategory && (
        <CategoryFormModal
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSuccess={(updated) => {
            setCategories((prev) =>
              prev.map((c) => (c.category_id === updated.category_id ? updated : c))
            );
            setEditingCategory(null);
            showToast(`Categoria "${updated.name}" atualizada!`);
          }}
        />
      )}
    </div>
  );
}

// Modal Formulário de Categoria conectado ao Backend
function CategoryFormModal({
  category,
  onClose,
  onSuccess,
}: {
  category?: Category;
  onClose: () => void;
  onSuccess: (cat: Category) => void;
}) {
  const [name, setName] = useState(category?.name || '');
  const [slug, setSlug] = useState(category?.slug || '');
  const [assetType, setAssetType] = useState<string>(category?.asset_type || 'accessory');
  const [description, setDescription] = useState(category?.description || '');
  const [status, setStatus] = useState<string>(category?.status || 'active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!category) {
      setSlug(
        val
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('O nome da categoria é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (category) {
        // Atualizar
        const res = await updateCategory(category.category_id, {
          name: name.trim(),
          slug: slug.trim(),
          asset_type: assetType,
          description: description.trim() || null,
          status,
        });
        onSuccess(res.data);
      } else {
        // Criar
        const res = await createCategory({
          name: name.trim(),
          slug: slug.trim(),
          asset_type: assetType,
          description: description.trim() || null,
          status,
        });
        onSuccess(res.data);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || 'Erro ao salvar categoria no banco.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="glass-card rounded-3xl border border-white/10 max-w-md w-full p-6 space-y-5 relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1">
            <Tags className="w-3 h-3" />
            <span>{category ? 'Editar Registro' : 'Novo Registro'}</span>
          </div>
          <h3 className="text-xl font-bold text-white">
            {category ? 'Editar Categoria' : 'Cadastrar Nova Categoria'}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Salva na tabela SQL Server <code className="text-indigo-400">categories</code>.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Nome da Categoria *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ex: Chapéus & Capuzes"
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Slug (URL) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="chapeus-capuzes"
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white font-mono placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Tipo de Ativo
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value)}
                className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="hat">Chapéu / Cabeça</option>
                <option value="shirt">Camisa / Tronco</option>
                <option value="pants">Calça / Pernas</option>
                <option value="accessory">Acessório / Armas</option>
                <option value="gear">Equipamento</option>
                <option value="other">Outro / Especial</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Descrição
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva quais modelos pertencem a esta categoria..."
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Status da Categoria
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-[#121217] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="active">Ativa (Visível para criadores e catálogo)</option>
              <option value="inactive">Inativa (Oculta temporariamente)</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar Categoria</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
