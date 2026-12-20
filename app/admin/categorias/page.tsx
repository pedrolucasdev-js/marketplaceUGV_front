'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { AdminPage, AdminPageHeader, MasterBadge, adminButton } from '@/components/admin/admin-page';
import { Pagination, usePagination } from '@/components/ui/pagination';
import { TbTags, TbPlus, TbPencil, TbTrash, TbCircleCheck, TbCircleX, TbX, TbSearch, TbStack2, TbCrown, TbShirt, TbTool, TbHelpCircle, TbChevronRight, TbChevronDown, TbCheck, TbTag, TbLoader2, TbAlertCircle, TbBoxMultiple, TbCornerDownRight, TbUserCircle, TbShoe } from 'react-icons/tb';
import {
  Category,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  buildCategoryTree,
} from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { useConfirmDelete } from '@/components/ui/confirm-delete-modal';
import { BrandLogo } from '@/components/brand/brand-logo';

const ASSET_TYPE_ICONS: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  hat: { label: 'Chapéu / Cabeça', icon: TbCrown },
  shirt: { label: 'Camisa / Tronco', icon: TbShirt },
  pants: { label: 'Calça / Pernas', icon: TbShoe },
  accessory: { label: 'Acessório / Armas', icon: TbTag },
  gear: { label: 'Equipamento', icon: TbTool },
  other: { label: 'Outro / Especial', icon: TbHelpCircle },
};

type FormState =
  | { kind: 'category'; category?: Category }
  | { kind: 'subcategory'; parent: Category; category?: Category };

export default function AdminCategoriasPage() {
  const { user } = useAuth();
  const isMaster = user?.role === 'admin' || user?.masterrole === true;

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [form, setForm] = useState<FormState | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadCategories = useCallback(async () => {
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
    let isMounted = true;
    getCategories()
      .then((res) => {
        if (isMounted) setCategories(res.data || []);
      })
      .catch((err: unknown) => {
        if (isMounted) {
          const error = err as { message?: string };
          setErrorMessage(error.message || 'Erro ao carregar categorias do banco de dados.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const canManage = useCallback(
    (cat: Category) =>
      isMaster || (!!cat.parent_id && !!user && cat.created_by === user.user_id),
    [isMaster, user]
  );

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  // Busca: mostra a categoria se ela ou alguma subcategoria corresponder
  const filteredTree = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = (c: Category) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.description?.toLowerCase().includes(q) ?? false);

    return tree
      .map((root) => {
        let children = root.children;
        if (onlyMine && user) children = children.filter((c) => c.created_by === user.user_id);
        const rootMatches = matches(root);
        if (!rootMatches) children = children.filter(matches);
        return { ...root, children, visible: (rootMatches && !onlyMine) || children.length > 0 };
      })
      .filter((root) => root.visible);
  }, [tree, search, onlyMine, user]);

  // Paginação das categorias principais; volta à página 1 quando a busca ou o filtro mudam.
  const pagination = usePagination(filteredTree, { pageSize: 10, resetKey: [search, onlyMine] });

  const stats = useMemo(() => {
    const roots = categories.filter((c) => !c.parent_id);
    const subs = categories.filter((c) => c.parent_id);
    const mine = user ? subs.filter((c) => c.created_by === user.user_id).length : 0;
    return { roots: roots.length, subs: subs.length, mine };
  }, [categories, user]);

  const toggleCollapsed = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleStatus = async (cat: Category) => {
    const nextStatus = cat.status === 'active' ? 'inactive' : 'active';
    try {
      await updateCategory(cat.category_id, { status: nextStatus });
      await loadCategories();
      showToast(
        nextStatus === 'active'
          ? `"${cat.name}" ativada!`
          : `"${cat.name}" desativada temporariamente.`
      );
    } catch (err: unknown) {
      const error = err as { message?: string };
      alert(`Erro ao alterar status: ${error.message || 'Erro desconhecido'}`);
    }
  };

  const { confirmDelete, ConfirmDeleteDialog } = useConfirmDelete();

  const handleDelete = (cat: Category) => {
    const isSub = !!cat.parent_id;
    confirmDelete({
      title: isSub ? 'Excluir Subcategoria' : 'Excluir Categoria',
      itemName: cat.name,
      itemType: isSub ? 'Subcategoria' : 'Categoria',
      itemDetails: (
        <span className="font-mono text-xs bg-muted dark:bg-zinc-800 px-1.5 py-0.5 rounded text-foreground dark:text-zinc-300 font-semibold">
          ID: #{cat.category_id} ({cat.slug})
        </span>
      ),
      description: isSub
        ? `Tem certeza que deseja excluir a subcategoria "${cat.name}"? Os produtos dela ficarão sem categoria vinculada.`
        : `Tem certeza que deseja excluir a categoria "${cat.name}"? É preciso excluir as subcategorias dela antes. Os produtos associados ficarão sem categoria vinculada.`,
      confirmText: isSub ? 'Sim, Excluir Subcategoria' : 'Sim, Excluir Categoria',
      onConfirm: async () => {
        await deleteCategory(cat.category_id);
        await loadCategories();
        showToast(`"${cat.name}" removida com sucesso.`);
      },
    });
  };

  return (
    <div className="text-foreground">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-xl flex items-center gap-2">
            <TbCheck className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <AdminPage>
        <AdminPageHeader
          title={isMaster ? 'Categorias e subcategorias' : 'Subcategorias'}
          badge={isMaster ? <MasterBadge /> : undefined}
          description="Organize a árvore de categorias usada no cadastro de produtos e nos filtros da loja."
          actions={
            <>
              <Link href="/admin/estoque" className={adminButton.secondary}>
                <TbBoxMultiple aria-hidden="true" className="size-3.5" />
                Ver estoque
              </Link>
              {isMaster && (
                <button type="button" onClick={() => setForm({ kind: 'category' })} className={adminButton.primary}>
                  <TbPlus aria-hidden="true" className="size-3.5" />
                  Nova categoria
                </button>
              )}
            </>
          }
        />
        {/* Banner Informativo */}
        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3">
          <p className="max-w-3xl text-[13px] leading-relaxed text-muted-foreground">
            {isMaster ? (
              <>
                Você cadastra as <strong>categorias principais</strong> (ex.: Cabeça, Tronco, Pernas).
                Os vendedores cadastram as <strong>subcategorias</strong> dentro delas (ex.: Cabeça → Chapéus,
                Cabelos). Como master, você também pode editar ou excluir qualquer subcategoria.
              </>
            ) : (
              <>
                As <strong>categorias principais</strong> são definidas pela plataforma. Você pode criar
                <strong> subcategorias</strong> dentro delas para organizar seus produtos (ex.: Cabeça → Chapéus,
                Cabelos) e editar ou excluir as que você criou.
              </>
            )}
          </p>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TbAlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={loadCategories}
              className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-semibold cursor-pointer"
            >
              Recarregar
            </button>
          </div>
        )}

        {/* Métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard icon={TbStack2} label="Categorias principais" value={stats.roots} tone="indigo" />
          <MetricCard icon={TbCornerDownRight} label="Subcategorias" value={stats.subs} tone="emerald" />
          <MetricCard icon={TbUserCircle} label="Criadas por você" value={stats.mine} tone="slate" />
        </div>

        {/* Barra de Busca */}
        <div className="bg-card rounded-xl p-4 border border-border shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <TbSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar categoria ou subcategoria..."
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

          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
              className="accent-indigo-600"
            />
            Só as subcategorias que eu criei
          </label>
        </div>

        {/* Árvore de categorias */}
        {isLoading ? (
          <div className="bg-card rounded-xl p-12 border border-border shadow-xs flex flex-col items-center justify-center text-muted-foreground gap-3">
            <BrandLogo size={56} />
            <span className="text-xs font-medium">Carregando categorias...</span>
          </div>
        ) : filteredTree.length === 0 ? (
          <div className="bg-card rounded-xl p-12 border border-border shadow-xs text-center space-y-3">
            <div className="w-14 h-14 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
              <TbTags className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-foreground">Nenhuma categoria encontrada</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {categories.length === 0
                ? isMaster
                  ? 'Cadastre a primeira categoria principal (ex.: Cabeça).'
                  : 'A plataforma ainda não cadastrou categorias principais.'
                : 'Nenhuma categoria corresponde ao filtro.'}
            </p>
            {isMaster && categories.length === 0 && (
              <button
                onClick={() => setForm({ kind: 'category' })}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                Criar Nova Categoria
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {pagination.items.map((root) => {
              const typeConfig = ASSET_TYPE_ICONS[root.asset_type] || ASSET_TYPE_ICONS.other;
              const IconComponent = typeConfig.icon;
              const isOpen = !collapsed.has(root.category_id) || !!search;
              const totalProducts =
                (root.products_count ?? 0) +
                root.children.reduce((sum, c) => sum + (c.products_count ?? 0), 0);
              const rootActive = root.status === 'active';

              return (
                <div
                  key={root.category_id}
                  className="bg-card rounded-xl border border-border shadow-xs overflow-hidden"
                >
                  {/* Linha da categoria principal */}
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <button
                      onClick={() => toggleCollapsed(root.category_id)}
                      className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                      title={isOpen ? 'Recolher' : 'Expandir'}
                    >
                      {isOpen ? <TbChevronDown className="w-4 h-4" /> : <TbChevronRight className="w-4 h-4" />}
                    </button>
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-[160px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-sm">{root.name}</span>
                        <StatusBadge
                          active={rootActive}
                          onClick={isMaster ? () => toggleStatus(root) : undefined}
                        />
                      </div>
                      <span className="text-[11px] text-muted-foreground font-mono">/{root.slug}</span>
                      {root.description && (
                        <p className="text-[11px] text-muted-foreground truncate max-w-md">{root.description}</p>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-muted border border-border text-foreground">
                      <IconComponent className="w-3 h-3 text-indigo-600" />
                      <span>{typeConfig.label}</span>
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      <strong className="text-foreground">{root.children.length}</strong> subcategorias ·{' '}
                      <strong className="text-foreground">{totalProducts}</strong> produtos
                    </span>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setForm({ kind: 'subcategory', parent: root })}
                        disabled={!rootActive && !isMaster}
                        className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title={!rootActive && !isMaster ? 'Categoria inativa' : 'Nova subcategoria'}
                      >
                        <TbPlus className="w-3.5 h-3.5" />
                        Subcategoria
                      </button>
                      {isMaster && (
                        <>
                          <IconButton title="Editar Categoria" onClick={() => setForm({ kind: 'category', category: root })}>
                            <TbPencil className="w-4 h-4" />
                          </IconButton>
                          <IconButton title="Excluir Categoria" danger onClick={() => handleDelete(root)}>
                            <TbTrash className="w-4 h-4" />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Subcategorias */}
                  {isOpen && (
                    <div className="border-t border-border bg-muted/50">
                      {root.children.length === 0 ? (
                        <p className="px-14 py-3 text-[11px] text-muted-foreground">
                          Nenhuma subcategoria ainda. Ex.: {exampleFor(root)}.
                        </p>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {root.children.map((sub) => {
                            const editable = canManage(sub);
                            const mine = !!user && sub.created_by === user.user_id;
                            return (
                              <li key={sub.category_id} className="flex flex-wrap items-center gap-3 pl-14 pr-4 py-2.5">
                                <TbCornerDownRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                <div className="flex-1 min-w-[140px]">
                                  <span className="font-semibold text-foreground text-xs">{sub.name}</span>
                                  {sub.description && (
                                    <p className="text-[11px] text-muted-foreground truncate max-w-md">{sub.description}</p>
                                  )}
                                </div>
                                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                  <TbUserCircle className="w-3 h-3" />
                                  {mine ? 'Você' : sub.created_by_username || 'Plataforma'}
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-card border border-border text-foreground font-semibold text-[11px]">
                                  {sub.products_count ?? 0} produtos
                                </span>
                                <StatusBadge
                                  active={sub.status === 'active'}
                                  onClick={editable ? () => toggleStatus(sub) : undefined}
                                />
                                {editable ? (
                                  <div className="inline-flex items-center gap-1">
                                    <IconButton
                                      title="Editar Subcategoria"
                                      onClick={() => setForm({ kind: 'subcategory', parent: root, category: sub })}
                                    >
                                      <TbPencil className="w-3.5 h-3.5" />
                                    </IconButton>
                                    <IconButton title="Excluir Subcategoria" danger onClick={() => handleDelete(sub)}>
                                      <TbTrash className="w-3.5 h-3.5" />
                                    </IconButton>
                                  </div>
                                ) : (
                                  <span className="w-[60px]" />
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <Pagination
              {...pagination.props}
              itemLabel="categorias"
              className="rounded-xl border border-border bg-card px-4 py-3 text-foreground shadow-xs"
            />
          </div>
        )}
      </AdminPage>

      {form && (
        <CategoryFormModal
          form={form}
          onClose={() => setForm(null)}
          onSuccess={async (saved, created) => {
            setForm(null);
            await loadCategories();
            const what = saved.parent_id ? 'Subcategoria' : 'Categoria';
            showToast(`${what} "${saved.name}" ${created ? 'criada' : 'atualizada'}!`);
          }}
        />
      )}

      <ConfirmDeleteDialog />
    </div>
  );
}

function exampleFor(root: Category): string {
  const examples: Record<string, string> = {
    hat: 'Chapéus, Cabelos, Óculos',
    shirt: 'Camisetas, Jaquetas, Moletons',
    pants: 'Calças, Shorts, Saias',
    accessory: 'Espadas, Mochilas, Asas',
    gear: 'Ferramentas, Veículos',
  };
  return examples[root.asset_type] || 'Mapas urbanos, Efeitos de magia';
}

function MetricCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  tone: 'indigo' | 'emerald' | 'slate';
}) {
  const tones = {
    indigo: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    emerald: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    slate: 'bg-muted border-border text-muted-foreground',
  };
  return (
    <div className="rounded-xl p-5 border border-border bg-card shadow-xs flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <span className="text-xs text-muted-foreground font-medium block">{label}</span>
        <span className="text-2xl font-semibold text-foreground">{value}</span>
      </div>
    </div>
  );
}

function StatusBadge({ active, onClick }: { active: boolean; onClick?: () => void }) {
  const className = `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
    active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-muted text-muted-foreground border-border'
  } ${onClick ? 'cursor-pointer hover:brightness-95' : ''}`;
  const content = active ? (
    <>
      <TbCircleCheck className="w-3 h-3 text-emerald-600" />
      <span>Ativa</span>
    </>
  ) : (
    <>
      <TbCircleX className="w-3 h-3 text-muted-foreground" />
      <span>Inativa</span>
    </>
  );
  return onClick ? (
    <button onClick={onClick} className={className} title="Clique para alternar status">
      {content}
    </button>
  ) : (
    <span className={className}>{content}</span>
  );
}

function IconButton({
  title,
  onClick,
  danger,
  children,
}: {
  title: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
        danger
          ? 'text-muted-foreground hover:text-red-600 hover:bg-red-50'
          : 'text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50'
      }`}
    >
      {children}
    </button>
  );
}

// Modal de cadastro/edição de categoria principal ou subcategoria
function CategoryFormModal({
  form,
  onClose,
  onSuccess,
}: {
  form: FormState;
  onClose: () => void;
  onSuccess: (cat: Category, created: boolean) => void;
}) {
  const category = form.category;
  const isSub = form.kind === 'subcategory';
  const parent = isSub ? form.parent : null;

  const [name, setName] = useState(category?.name || '');
  const [slug, setSlug] = useState(category?.slug || '');
  const [assetType, setAssetType] = useState<string>(category?.asset_type || 'accessory');
  const [description, setDescription] = useState(category?.description || '');
  const [status, setStatus] = useState<string>(category?.status || 'active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!category && !isSub) {
      setSlug(
        val
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('O nome é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload = isSub
      ? { name: name.trim(), description: description.trim() || null, status }
      : {
          name: name.trim(),
          slug: slug.trim(),
          asset_type: assetType,
          description: description.trim() || null,
          status,
        };

    try {
      if (category) {
        const res = await updateCategory(category.category_id, payload);
        onSuccess(res.data, false);
      } else {
        const res = await createCategory({ ...payload, parent_id: parent?.category_id ?? null });
        onSuccess(res.data, true);
      }
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e.message || 'Erro ao salvar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const noun = isSub ? 'Subcategoria' : 'Categoria';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-xl border border-border max-w-md w-full p-6 space-y-5 relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        >
          <TbX className="w-5 h-5" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-semibold mb-1">
            <TbTags className="w-3 h-3" />
            <span>{category ? 'Editar' : 'Novo cadastro'}</span>
          </div>
          <h3 className="text-xl font-semibold text-foreground">
            {category ? `Editar ${noun}` : `Cadastrar ${noun}`}
          </h3>
          {parent && (
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
              Dentro de <strong className="text-foreground">{parent.name}</strong>
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <TbAlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">Nome da {noun} *</label>
            <input
              type="text"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={isSub ? 'Ex: Chapéus' : 'Ex: Cabeça'}
              className="w-full bg-muted/50 border border-border rounded-lg px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors"
            />
          </div>

          {!isSub && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Slug (URL) *</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="cabeca"
                  className="w-full bg-muted/50 border border-border rounded-lg px-3.5 py-2 text-xs text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Tipo de Ativo</label>
                <select
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value)}
                  className="w-full bg-muted/50 border border-border rounded-lg px-3.5 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors cursor-pointer"
                >
                  {Object.entries(ASSET_TYPE_ICONS).map(([value, { label }]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">Descrição</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isSub ? 'Quais itens entram nesta subcategoria...' : 'Descreva quais itens pertencem a esta categoria...'}
              className="w-full bg-muted/50 border border-border rounded-lg px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-muted/50 border border-border rounded-lg px-3.5 py-2 text-xs text-foreground focus:outline-none focus:border-ring focus:bg-card transition-colors cursor-pointer"
            >
              <option value="active">Ativa (visível no catálogo)</option>
              <option value="inactive">Inativa (oculta temporariamente)</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
            >
              {isSubmitting ? (
                <>
                  <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <TbCheck className="w-3.5 h-3.5" />
                  <span>Salvar {noun}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
