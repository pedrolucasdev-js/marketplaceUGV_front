'use client';

import React, { useMemo, useState } from 'react';
import { TbCheck, TbLoader2, TbPlus, TbX } from 'react-icons/tb';
import { AssetType, Category, buildCategoryTree, createCategory } from '@/lib/api';

interface CategoriaSubcategoriaSelectProps {
  categoryId: number | null;
  setCategoryId: (val: number | null) => void;
  categories: Category[];
  setAssetType: (val: AssetType) => void;
  /** Chamado quando o vendedor cadastra uma subcategoria nova pelo formulário. */
  onCategoryCreated?: (category: Category) => void;
}

const selectClass =
  'w-full px-3 py-2.5 rounded-lg bg-muted/50 border border-border text-foreground text-sm focus:outline-none focus:border-ring focus:bg-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const labelClass = 'block text-xs font-semibold text-foreground mb-2';

/**
 * Dois seletores encadeados: Categoria principal (do master) → Subcategoria (dos vendedores).
 * O produto guarda o id mais específico escolhido (subcategoria, ou a categoria se não houver).
 */
export function CategoriaSubcategoriaSelect({
  categoryId,
  setCategoryId,
  categories,
  setAssetType,
  onCategoryCreated,
}: CategoriaSubcategoriaSelectProps) {
  const tree = useMemo(
    () => buildCategoryTree(categories.filter((c) => c.status === 'active' || c.category_id === categoryId)),
    [categories, categoryId]
  );

  const selected = categories.find((c) => c.category_id === categoryId) ?? null;
  const rootId = selected ? selected.parent_id ?? selected.category_id : null;
  const root = tree.find((r) => r.category_id === rootId) ?? null;
  const subId = selected?.parent_id ? selected.category_id : null;

  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectRoot = (id: number | null) => {
    setCategoryId(id);
    setIsCreating(false);
    const found = tree.find((r) => r.category_id === id);
    if (found) setAssetType(found.asset_type as AssetType);
  };

  const selectSub = (id: number | null) => {
    setCategoryId(id ?? rootId);
  };

  const saveSubcategory = async () => {
    if (!root || newName.trim().length < 2) {
      setError('Digite um nome com pelo menos 2 letras.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const res = await createCategory({ name: newName.trim(), parent_id: root.category_id });
      onCategoryCreated?.(res.data);
      setCategoryId(res.data.category_id);
      setNewName('');
      setIsCreating(false);
    } catch (err: unknown) {
      setError((err as { message?: string }).message || 'Não foi possível criar a subcategoria.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div>
        <label className={labelClass}>Categoria</label>
        <select
          value={rootId ?? ''}
          onChange={(e) => selectRoot(e.target.value ? Number(e.target.value) : null)}
          className={selectClass}
        >
          <option value="">Selecione uma categoria</option>
          {tree.map((c) => (
            <option key={c.category_id} value={c.category_id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={labelClass}>Subcategoria</label>
        {isCreating ? (
          <div className="space-y-1">
            <div className="flex gap-1.5">
              <input
                autoFocus
                value={newName}
                maxLength={100}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void saveSubcategory();
                  }
                  if (e.key === 'Escape') setIsCreating(false);
                }}
                placeholder="Ex: Chapéus"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-card border border-indigo-300 text-foreground text-sm focus:outline-none focus:border-ring"
              />
              <button
                type="button"
                onClick={() => void saveSubcategory()}
                disabled={isSaving}
                title="Salvar subcategoria"
                className="px-2.5 rounded-xl bg-primary hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
              >
                {isSaving ? <TbLoader2 className="w-4 h-4 animate-spin" /> : <TbCheck className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setError(null);
                }}
                title="Cancelar"
                className="px-2.5 rounded-xl bg-muted hover:bg-slate-200 text-muted-foreground cursor-pointer"
              >
                <TbX className="w-4 h-4" />
              </button>
            </div>
            {error && <p className="text-[11px] text-red-600">{error}</p>}
          </div>
        ) : (
          <div className="flex gap-1.5">
            <select
              value={subId ?? ''}
              onChange={(e) => selectSub(e.target.value ? Number(e.target.value) : null)}
              disabled={!root}
              className={selectClass}
            >
              <option value="">
                {!root ? 'Escolha a categoria primeiro' : root.children.length ? 'Sem subcategoria' : 'Nenhuma cadastrada'}
              </option>
              {root?.children.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setIsCreating(true);
                setError(null);
              }}
              disabled={!root}
              title="Cadastrar nova subcategoria"
              className="px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <TbPlus className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
