/** Categorias e subcategorias. */
import { request } from './client';

/* =========================================================================
 * MÓDULO DE CATEGORIAS (Tabela categories)
 * ========================================================================= */

export interface CategoryRef {
  category_id: number;
  name: string;
  slug: string;
}

export interface Category {
  category_id: number;
  /** null = categoria principal (cadastrada pelo master); número = subcategoria. */
  parent_id?: number | null;
  parent?: CategoryRef | null;
  created_by?: number | null;
  created_by_username?: string | null;
  children_count?: number;
  name: string;
  slug: string;
  asset_type: string;
  description?: string | null;
  icon_url?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  products_count?: number;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  /** Informe para criar uma subcategoria. */
  parent_id?: number | null;
  /** Obrigatório só para categoria principal; a subcategoria herda da principal. */
  asset_type?: string;
  description?: string | null;
  icon_url?: string | null;
  status?: string;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export async function getCategories(params?: {
  search?: string;
  asset_type?: string;
  status?: string;
  /** "root" = só categorias principais; id = subcategorias dessa categoria. */
  parent_id?: number | 'root';
}): Promise<{ success: boolean; data: Category[] }> {
  const query = new URLSearchParams();
  if (params?.parent_id !== undefined) query.set('parent_id', String(params.parent_id));
  if (params?.search) query.set('search', params.search);
  if (params?.asset_type) query.set('asset_type', params.asset_type);
  if (params?.status) query.set('status', params.status);

  const qs = query.toString();
  return request<{ success: boolean; data: Category[] }>(
    `/api/categories${qs ? `?${qs}` : ''}`,
    { method: 'GET' }
  );
}

export async function createCategory(
  payload: CreateCategoryPayload
): Promise<{ success: boolean; data: Category; message: string }> {
  return request<{ success: boolean; data: Category; message: string }>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCategory(
  id: number,
  payload: UpdateCategoryPayload
): Promise<{ success: boolean; data: Category; message: string }> {
  return request<{ success: boolean; data: Category; message: string }>(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/** Agrupa a lista plana em categorias principais com suas subcategorias. */
export function buildCategoryTree(categories: Category[]): Array<Category & { children: Category[] }> {
  const roots = categories
    .filter((c) => !c.parent_id)
    .map((c) => ({ ...c, children: [] as Category[] }));
  const byId = new Map(roots.map((r) => [r.category_id, r]));
  for (const c of categories) {
    if (c.parent_id) byId.get(c.parent_id)?.children.push(c);
  }
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, 'pt-BR');
  roots.sort(byName).forEach((r) => r.children.sort(byName));
  return roots;
}

/** Nome para exibição: "Cabeça › Chapéus". */
export function categoryLabel(category?: Category | null): string {
  if (!category) return '';
  return category.parent ? `${category.parent.name} › ${category.name}` : category.name;
}

export async function deleteCategory(id: number): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}
