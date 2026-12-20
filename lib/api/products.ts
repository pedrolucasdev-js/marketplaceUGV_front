/** Produtos UGC (listagem, cadastro, edição e exclusão). */
import type { Category } from './categories';
import { request } from './client';
import type { Product3DFile } from './uploads';

/* =========================================================================
 * MÓDULO DE PRODUTOS UGC COM SUPORTE A FOTOS EM MÚLTIPLOS ÂNGULOS E 3D
 * ========================================================================= */

export type AssetType = 'hat' | 'shirt' | 'pants' | 'accessory' | 'gear' | 'other' | string;
export type ProductStatus = 'draft' | 'pending_review' | 'published' | 'rejected' | 'archived' | 'reserved' | 'sold';

export interface Product {
  item_id: number;
  creator_id?: number | null;
  category_id?: number | null;
  title: string;
  description?: string | null;
  price: number;
  currency: string;
  roblox_asset_id?: string | null;
  asset_type: AssetType;
  thumbnail_url?: string | null;

  // Fotos em múltiplos ângulos
  image_front_url?: string | null;
  image_back_url?: string | null;
  image_left_url?: string | null;
  image_right_url?: string | null;

  preview_images?: string[] | string | null;
  preview_videos?: string[] | null;
  model_3d_url?: string | null;
  model_3d_filename?: string | null;
  model_3d_format?: string | null;
  model_3d_filesize?: number | null;
  model_3d_files?: Product3DFile[] | null;
  status: ProductStatus;
  tags?: string[] | string | null;
  created_at: string;
  updated_at: string;
  creator?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    banner_url?: string | null;
    bio?: string | null;
    roblox_user_id?: string | null;
    roblox_profile_url?: string | null;
    created_at?: string | null;
  } | null;
  category?: Category | null;
}

export interface ProductListResponse {
  success: boolean;
  data: {
    products: Product[];
    total: number;
    limit: number;
    offset: number;
  };
  timestamp: string;
}

export interface SingleProductResponse {
  success: boolean;
  message?: string;
  data: Product;
  timestamp: string;
}

export interface ProductQueryParams {
  creator_id?: number;
  category_id?: number;
  asset_type?: AssetType;
  status?: ProductStatus;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
  offset?: number;
}

export interface CreateProductPayload {
  creator_id?: number | null;
  category_id?: number | null;
  title: string;
  description?: string | null;
  price: number;
  currency?: string;
  roblox_asset_id?: string | null;
  asset_type: AssetType;
  thumbnail_url?: string | null;
  image_front_url?: string | null;
  image_back_url?: string | null;
  image_left_url?: string | null;
  image_right_url?: string | null;
  preview_images?: string[] | string | null;
  preview_videos?: string[] | null;
  model_3d_url?: string | null;
  model_3d_filename?: string | null;
  model_3d_format?: string | null;
  model_3d_filesize?: number | null;
  model_3d_files?: Product3DFile[] | null;
  status?: ProductStatus;
  tags?: string[] | string | null;
}

export type UpdateProductPayload = Partial<CreateProductPayload>;

export async function getProducts(params?: ProductQueryParams, signal?: AbortSignal): Promise<ProductListResponse> {
  const queryParams = new URLSearchParams();

  if (params) {
    if (params.creator_id !== undefined && params.creator_id !== null) {
      queryParams.set('creator_id', String(params.creator_id));
    }
    if (params.category_id !== undefined && params.category_id !== null) {
      queryParams.set('category_id', String(params.category_id));
    }
    if (params.asset_type) {
      queryParams.set('asset_type', params.asset_type);
    }
    if (params.status) {
      queryParams.set('status', params.status);
    }
    if (params.search) {
      queryParams.set('search', params.search);
    }
    if (params.minPrice !== undefined) {
      queryParams.set('minPrice', String(params.minPrice));
    }
    if (params.maxPrice !== undefined) {
      queryParams.set('maxPrice', String(params.maxPrice));
    }
    if (params.limit !== undefined) {
      queryParams.set('limit', String(params.limit));
    }
    if (params.offset !== undefined) {
      queryParams.set('offset', String(params.offset));
    }
  }

  const queryString = queryParams.toString();
  const endpoint = `/api/products${queryString ? `?${queryString}` : ''}`;
  return request<ProductListResponse>(endpoint, { method: 'GET', signal });
}

export async function getProductById(id: number): Promise<SingleProductResponse> {
  return request<SingleProductResponse>(`/api/products/${id}`, { method: 'GET' });
}

async function getMyProducts(limit: number, offset: number, signal?: AbortSignal, search?: string): Promise<ProductListResponse> {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (search) query.set('search', search);
  return request<ProductListResponse>(`/api/products/mine?${query}`, { method: 'GET', signal });
}

export async function listMyProducts(options: { signal?: AbortSignal; search?: string } = {}): Promise<Product[]> {
  const { signal, search } = options;
  const products: Product[] = [];
  let page: ProductListResponse['data'];
  do {
    page = (await getMyProducts(100, products.length, signal, search)).data;
    products.push(...page.products);
  } while (page.products.length > 0 && products.length < page.total);
  return products;
}

export async function getMyProductById(id: number, signal?: AbortSignal): Promise<SingleProductResponse> {
  return request<SingleProductResponse>(`/api/products/mine/${id}`, { method: 'GET', signal });
}

export async function createProduct(payload: CreateProductPayload): Promise<SingleProductResponse> {
  return request<SingleProductResponse>('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(
  id: number,
  payload: UpdateProductPayload
): Promise<SingleProductResponse> {
  return request<SingleProductResponse>(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export interface DeleteProductResponse {
  success: boolean;
  message: string;
  data?: {
    deleted: boolean;
    archived?: boolean;
  };
}

export async function deleteProduct(id: number): Promise<DeleteProductResponse> {
  return request<DeleteProductResponse>(`/api/products/${id}`, {
    method: 'DELETE',
  });
}
