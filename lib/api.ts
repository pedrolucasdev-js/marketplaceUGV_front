import { startUploadTask, type UploadKind } from './upload-progress';

export interface User {
  user_id: number;
  username: string;
  email: string;
  avatar_url?: string | null;
  roblox_user_id?: string | null;
  role: 'buyer' | 'creator' | 'admin';
  masterrole?: boolean;
  status: 'active' | 'suspended' | 'banned';
  bio?: string | null;
  banner_url?: string | null;
  pix_key?: string | null;
  stripe_account_id?: string | null;
  stripe_account_status?: string | null;
  bank_name?: string | null;
  bank_agency?: string | null;
  bank_account?: string | null;
  bank_account_type?: string | null;
  bank_holder_name?: string | null;
  bank_holder_document?: string | null;
  roblox_profile_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthSuccessData {
  user: User;
  token: string;
  expiresIn: string;
}

export interface AuthApiResponse {
  success: boolean;
  message: string;
  data: AuthSuccessData;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
  details?: unknown;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  role?: 'buyer' | 'creator';
  roblox_user_id?: string | null;
  avatar_url?: string | null;
}

export interface LoginPayload {
  email?: string;
  username?: string;
  password: string;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3333';

/**
 * Converte um caminho relativo de arquivo (/uploads/...) para URL absoluta com host da API
 */
export function resolveFileUrl(url?: string | null): string {
  url = url?.trim();
  if (!url) return '';
  if (/^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)?\/?uploads\/images\//i.test(url)) {
    return '/' + url.replace(/^(?:https?:\/\/[^/]+)?\//i, '');
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  if (url.startsWith('/images/')) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function getDownload3DUrl(
  productId: number,
  options?: {
    fileIndex?: number;
    filename?: string;
  }
): string {
  const params = new URLSearchParams();
  if (options?.fileIndex !== undefined) {
    params.set('fileIndex', String(options.fileIndex));
  }
  if (options?.filename) {
    params.set('filename', options.filename);
  }

  const query = params.toString();
  return `${API_BASE_URL}/api/products/${productId}/download-3d${query ? `?${query}` : ''}`;
}

/**
 * Faz requisições HTTP seguras para a API do backend
 */
export const AUTH_SESSION_REJECTED = 'ugc-auth-session-rejected';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  // Anexa o token JWT se presente no localStorage
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ugc_auth_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const targetUrl = `${API_BASE_URL}${endpoint}`;

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      ...options,
      headers,
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    const proxyUrl = endpoint.startsWith('/api')
      ? `/api/backend${endpoint.replace(/^\/api/, '')}`
      : `/api/backend${endpoint}`;

    try {
      response = await fetch(proxyUrl, {
        ...options,
        headers,
      });
    } catch {
      throw new Error(
        'Não foi possível conectar ao servidor backend. Verifique se a API está rodando na porta 3333.'
      );
    }
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined' &&
      (endpoint === '/api/auth/me' || endpoint.startsWith('/api/chat/'))) {
      const currentToken = localStorage.getItem('ugc_auth_token');
      if (currentToken && headers.get('Authorization') === `Bearer ${currentToken}`) {
        clearAuthSession();
        window.dispatchEvent(new Event(AUTH_SESSION_REJECTED));
      }
    }
    const errorMessage =
      data?.message ||
      (typeof data?.error === 'string' ? data.error : null) ||
      'Ocorreu um erro ao processar a requisição.';

    const error = new Error(errorMessage) as Error & { statusCode?: number; details?: unknown };
    error.statusCode = response.status;
    error.details = data?.details;
    throw error;
  }

  return data as T;
}

/**
 * Autentica o usuário pelo e-mail ou username e senha
 */
export async function loginUser(payload: LoginPayload): Promise<AuthApiResponse> {
  return request<AuthApiResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Cria um novo cadastro no Marketplace UGC
 */
export async function registerUser(payload: RegisterPayload): Promise<AuthApiResponse> {
  return request<AuthApiResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

const SENSITIVE_USER_FIELDS = [
  'pix_key',
  'bank_name',
  'bank_agency',
  'bank_account',
  'bank_account_type',
  'bank_holder_name',
  'bank_holder_document',
] as const;

/**
 * Cópia do usuário que pode ficar no navegador: sem chave Pix nem dados bancários.
 * Esses dados continuam disponíveis em memória (vindos de /api/auth/me) enquanto a página está aberta.
 */
export function toStoredUser(user: User): User {
  const copy: Record<string, unknown> = { ...user };
  for (const field of SENSITIVE_USER_FIELDS) delete copy[field];
  return copy as User;
}

/** Atributos dos cookies de sessão: `Secure` sempre que o site estiver em HTTPS. */
export function sessionCookieAttributes(): string {
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  return `path=/; max-age=86400; SameSite=Lax${secure}`;
}

/**
 * Salva a sessão do usuário no localStorage e cookies
 */
export function setAuthSession(authData: AuthSuccessData): void {
  if (typeof window === 'undefined') return;
  const attrs = sessionCookieAttributes();
  localStorage.setItem('ugc_auth_token', authData.token);
  localStorage.setItem('ugc_auth_user', JSON.stringify(toStoredUser(authData.user)));
  document.cookie = `ugc_auth_token=${authData.token}; ${attrs}`;
  document.cookie = `ugc_auth_role=${authData.user.role}; ${attrs}`;
  document.cookie = `ugc_auth_masterrole=${authData.user.masterrole ? 'true' : 'false'}; ${attrs}`;
}

/**
 * Recupera o usuário salvo na sessão local
 */
export function getAuthSession(): { user: User | null; token: string | null } {
  if (typeof window === 'undefined') {
    return { user: null, token: null };
  }

  const token = localStorage.getItem('ugc_auth_token');
  const userJson = localStorage.getItem('ugc_auth_user');

  let user: User | null = null;
  if (userJson) {
    try {
      user = JSON.parse(userJson);
      // Remove dados bancários gravados por versões anteriores do site.
      if (user && SENSITIVE_USER_FIELDS.some((field) => field in user!)) {
        user = toStoredUser(user);
        localStorage.setItem('ugc_auth_user', JSON.stringify(user));
      }
    } catch {
      user = null;
    }
  }

  return { user, token };
}

/**
 * Remove a sessão do usuário (Logout)
 */
export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('ugc_auth_token');
  localStorage.removeItem('ugc_auth_user');
  document.cookie = 'ugc_auth_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = 'ugc_auth_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = 'ugc_auth_masterrole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
}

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

export interface UpdateCategoryPayload extends Partial<CreateCategoryPayload> { }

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

/* =========================================================================
 * MÓDULO DE UPLOAD DE ARQUIVOS (Imagens e Modelos 3D Digitais)
 * ========================================================================= */

/**
 * Envia um FormData mostrando o andamento no painel global de envios
 * (components/upload-progress-panel.tsx). Usa XMLHttpRequest porque o fetch
 * não informa o progresso do envio. Quando o navegador termina de enviar,
 * o servidor ainda valida os arquivos e passa o antivírus: essa espera
 * aparece como etapa "verificando".
 */
function sendUpload<T>(endpoint: string, body: FormData, files: File[], kind: UploadKind): Promise<T> {
  const task = startUploadTask(files, kind);

  const send = (url: string) =>
    new Promise<{ status: number; data: unknown }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      const token = typeof window !== 'undefined' ? localStorage.getItem('ugc_auth_token') : null;
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (event) => {
        task.progress(event.loaded, event.lengthComputable ? event.total : undefined);
      };
      xhr.upload.onload = () => task.scanning();
      xhr.onload = () => {
        let data: unknown = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          data = null;
        }
        resolve({ status: xhr.status, data });
      };
      xhr.onerror = () => reject(new Error('network'));
      xhr.send(body);
    });

  return (async () => {
    let result: { status: number; data: unknown };
    try {
      try {
        result = await send(`${API_BASE_URL}${endpoint}`);
      } catch {
        // Mesmo fallback do request(): tenta pelo proxy do Next.
        result = await send(`/api/backend${endpoint.replace(/^\/api/, '')}`).catch(() => {
          throw new Error(
            'Não foi possível conectar ao servidor backend. Verifique se a API está rodando na porta 3333.'
          );
        });
      }
    } catch (error) {
      task.fail(error instanceof Error ? error.message : 'Falha no envio.');
      throw error;
    }

    const data = result.data as { message?: string; error?: unknown; details?: unknown } | null;
    if (result.status < 200 || result.status >= 300) {
      const message =
        data?.message ||
        (typeof data?.error === 'string' ? data.error : null) ||
        'Ocorreu um erro ao processar a requisição.';
      task.fail(message);
      const error = new Error(message) as Error & { statusCode?: number; details?: unknown };
      error.statusCode = result.status;
      error.details = data?.details;
      throw error;
    }

    task.done();
    return data as T;
  })();
}

export interface ImageUploadResult {
  url: string;
  filename: string;
  filesize: number;
}

export interface Model3DUploadResult {
  url: string;
  filename: string;
  stored_filename: string;
  format: string;
  filesize: number;
}

export async function uploadImage(file: File): Promise<ImageUploadResult> {
  return uploadMedia(file, '/api/upload/image');
}

export async function uploadHeroMedia(file: File): Promise<ImageUploadResult> {
  return uploadMedia(file, '/api/upload/hero-media');
}

export const MAX_PRODUCT_VIDEOS = 5;
export const isProductVideo = (file: File) => /\.(mp4|webm)$/i.test(file.name);

export async function uploadProductVideo(file: File): Promise<ImageUploadResult> {
  if (!isProductVideo(file) || file.size > 20 * 1024 * 1024) {
    throw new Error('Selecione um vídeo MP4 ou WebM de até 20 MB.');
  }
  return uploadMedia(file, '/api/upload/product-video');
}

async function uploadMedia(file: File, endpoint: string): Promise<ImageUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await sendUpload<{
    success: boolean;
    data: ImageUploadResult;
    message: string;
  }>(endpoint, formData, [file], 'media');

  if (!res?.success || !res.data?.url?.trim()) {
    throw new Error(res?.message || 'O servidor não retornou a URL do arquivo enviado.');
  }

  return res.data;
}

export async function uploadImages(files: File[]): Promise<ImageUploadResult[]> {
  if (!files || files.length === 0) return [];

  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const response = await sendUpload<{ data: { images: ImageUploadResult[] } }>(
    '/api/upload/images',
    formData,
    files,
    'media'
  );
  return response.data.images;
}

export async function uploadModel3D(file: File): Promise<Model3DUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await sendUpload<{
    success: boolean;
    data: Model3DUploadResult;
    message: string;
  }>('/api/upload/model-3d', formData, [file], 'deliverable');

  return res.data;
}

export interface Product3DFile {
  url: string;
  filename: string;
  stored_filename?: string;
  format: string;
  filesize: number;
  is_primary?: boolean;
}

/**
 * Envia múltiplos arquivos 3D (formatos variados, pacotes e texturas)
 */
/** Texto para avisar o vendedor sobre os arquivos que o servidor retirou do pacote. */
export function removedFilesMessage(removed: readonly string[]) {
  const names = removed.map(name => name.split('/').pop() || name);
  const shown = names.slice(0, 6).join(', ');
  const rest = names.length > 6 ? ` e mais ${names.length - 6}` : '';
  return `${removed.length} arquivo(s) em formato não aceito foram retirados do pacote (código, ZIPs internos ou backups): ${shown}${rest}. O restante foi enviado normalmente.`;
}

export async function uploadModels3D(
  files: File[],
  assetType?: AssetType,
  onRemoved?: (removed: string[]) => void,
): Promise<Product3DFile[]> {
  if (files.length === 0) return [];

  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const suffix = assetType ? '?' + new URLSearchParams({ asset_type: assetType }) : '';
  const response = await sendUpload<{ data: { files: (Product3DFile & { removed_files?: string[] })[] } }>(
    '/api/upload/models-3d' + suffix,
    formData,
    files,
    'deliverable'
  );
  // A lista de removidos é só um aviso: não deve ir para os anexos do produto.
  const removed = response.data.files.flatMap(file => file.removed_files ?? []);
  if (removed.length) onRemoved?.(removed);
  return response.data.files.map(file => {
    const attachment: Product3DFile & { removed_files?: string[] } = { ...file };
    delete attachment.removed_files;
    return attachment;
  });
}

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

export interface UpdateProductPayload extends Partial<CreateProductPayload> { }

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

/* =========================================================================
 * MÓDULO DE PEDIDOS E NOTIFICAÇÕES DE VENDAS
 * ========================================================================= */

export interface OrderItem {
  order_item_id: number;
  order_id: number;
  product_id: number;
  seller_id?: number | null;
  quantity: number;
  price_at_purchase: number;
  robux_at_purchase?: number;
  platform_fee?: number;
  seller_amount?: number;
  downloaded_at?: string | null;
  created_at: string;
  product?: Product | null;
  seller?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
  } | null;
  order?: {
    order_id: number;
    transaction_code: string;
    status?: string;
    buyer?: {
      user_id: number;
      username: string;
      avatar_url?: string | null;
    } | null;
  } | null;
}

export interface Order {
  order_id: number;
  buyer_id: number;
  total_price: number;
  currency: string;
  total_robux?: number;
  status: string;
  transaction_code: string;
  stripe_session_id?: string | null;
  asaas_checkout_id?: string | null;
  stripe_payment_intent_id?: string | null;
  platform_fee?: number;
  refund_reason?: string | null;
  refunded_at?: string | null;
  downloaded_at?: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  buyer?: User | null;
}

export interface Notification {
  notification_id: number;
  user_id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  order_id?: number | null;
  created_at: string;
}

/**
 * Realiza o checkout do carrinho e cria o pedido no banco de dados,
 * notificando os vendedores automaticamente
 */
type CheckoutItem = { product_id: number; quantity: number };

export interface CheckoutQuote {
  subtotal_cents: number;
  fee_amount_cents: number;
  /** Desconto do cupom (sai do valor dos produtos). */
  discount_cents?: number;
  coupon?: { code: string; description: string | null } | null;
  /** Motivo de o cupom informado não valer (a cotação continua válida sem ele). */
  coupon_error?: string | null;
  total_cents: number;
}

export function getCheckoutQuote(items: CheckoutItem[], signal?: AbortSignal, couponCode?: string) {
  return request<CheckoutQuote>('/api/settings/checkout-quote', {
    method: 'POST',
    body: JSON.stringify({ items, ...(couponCode ? { coupon_code: couponCode } : {}) }),
    signal,
  });
}

export function createAsaasCheckout(items: CheckoutItem[], expectedTotalCents: number, couponCode?: string) {
  return request<{ url: string }>('/api/asaas/checkout', {
    method: 'POST',
    body: JSON.stringify({
      items,
      expected_total_cents: expectedTotalCents,
      ...(couponCode ? { coupon_code: couponCode } : {}),
    }),
  });
}

/** Cliente voltou do Asaas sem pagar: encerra o checkout e devolve os itens à loja. */
export function cancelAsaasOrder(orderId: number) {
  return request<{ success: boolean; data: { cancelled: boolean } }>(`/api/asaas/orders/${orderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/* =========================================================================
 * SEGUIR VENDEDOR (com aprovação) — libera o chat
 * ========================================================================= */

export type FollowStatus = 'none' | 'pending' | 'accepted' | 'rejected' | 'unavailable';

export interface FollowState {
  status: FollowStatus;
  requested_at: string | null;
  /** Cliente recusado: data a partir da qual pode pedir de novo. */
  retry_at: string | null;
  can_message: boolean;
  followers_count: number;
}

export function getFollowStatus(sellerId: number) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/status/${sellerId}`, { method: 'GET' });
}

export function requestFollowSeller(sellerId: number, message?: string) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/${sellerId}`, {
    method: 'POST',
    body: JSON.stringify({ message: message?.trim() || undefined }),
  });
}

export function unfollowSeller(sellerId: number) {
  return request<{ success: boolean; data: FollowState }>(`/api/follows/${sellerId}`, { method: 'DELETE' });
}

export interface PublicFollower {
  user_id: number;
  username: string;
  avatar_url: string | null;
  is_seller: boolean;
  following_since: string;
}

export interface PublicFollowersPage {
  total: number;
  page: number;
  page_size: number;
  followers: PublicFollower[];
}

/** Seguidores aprovados exibidos no perfil público do vendedor. */
export function getSellerPublicFollowers(sellerId: number, page = 1) {
  return request<{ success: boolean; data: PublicFollowersPage }>(
    `/api/follows/sellers/${sellerId}/followers?page=${page}`,
    { method: 'GET' }
  );
}

export type FollowerListStatus = 'pending' | 'accepted' | 'rejected' | 'blocked';
export type FollowerAction = 'accept' | 'reject' | 'block' | 'unblock' | 'remove';

export interface FollowerEntry {
  follow_id: number;
  status: FollowerListStatus;
  message: string | null;
  requested_at: string;
  responded_at: string | null;
  follower: {
    user_id: number;
    username: string;
    avatar_url: string | null;
    member_since: string;
    account_status: string;
    purchases_from_you: number;
  };
}

export function getFollowers(status: FollowerListStatus) {
  return request<{ success: boolean; data: FollowerEntry[] }>(`/api/follows/followers?status=${status}`, {
    method: 'GET',
  });
}

export function getPendingFollowersCount() {
  return request<{ success: boolean; data: { pending: number } }>('/api/follows/followers/pending-count', {
    method: 'GET',
  });
}

export function respondToFollower(followerId: number, action: FollowerAction) {
  return request<{ success: boolean; data: { status: string } }>(`/api/follows/followers/${followerId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
}

/* =========================================================================
 * CUPONS DE DESCONTO (gestão exclusiva do Master)
 * ========================================================================= */

export interface Coupon {
  coupon_id: number;
  code: string;
  description: string | null;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  max_discount_cents: number | null;
  min_order_cents: number;
  max_uses: number | null;
  max_uses_per_user: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  uses: number;
}

export type CouponPayload = Partial<Omit<Coupon, 'coupon_id' | 'created_at' | 'uses'>>;

export function getCoupons() {
  return request<{ success: boolean; data: Coupon[] }>('/api/coupons', { method: 'GET' });
}

export function createCoupon(payload: CouponPayload) {
  return request<{ success: boolean; data: Coupon; message: string }>('/api/coupons', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCoupon(id: number, payload: CouponPayload) {
  return request<{ success: boolean; data: Coupon; message: string }>(`/api/coupons/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteCoupon(id: number) {
  return request<{ success: boolean; message: string; data: { deleted: boolean; deactivated: boolean } }>(
    `/api/coupons/${id}`,
    { method: 'DELETE' }
  );
}

export async function fetchPurchasedFile(productId: number, options?: { fileIndex?: number; filename?: string }) {
  const token = window.localStorage.getItem('ugc_auth_token');
  const url = getDownload3DUrl(productId, options);
  const response = await fetch(url, { cache: 'no-store', headers: token ? { Authorization: 'Bearer ' + token } : {} });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Não foi possível baixar este arquivo.');
  }
  const quotedName = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1];
  return { blob: await response.blob(), filename: quotedName ? decodeURIComponent(quotedName) : options?.filename || 'entregavel' };
}

export async function downloadProductFile(productId: number) {
  const { blob, filename } = await fetchPurchasedFile(productId);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function checkoutOrder(
  items: Array<{ product_id: number; quantity: number }>
): Promise<{ success: boolean; data: Order; message: string }> {
  return request<{ success: boolean; data: Order; message: string }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}


export async function getMyOrders(): Promise<{ success: boolean; data: Order[] }> {
  return request<{ success: boolean; data: Order[] }>('/api/orders/my-orders', {
    method: 'GET',
  });
}

/**
 * Consulta o histórico de vendas de produtos do criador autenticado
 */
export type AsaasSellerFinance = { state: 'unconfigured' } | {
  state: 'ready';
  balance: number;
  received: number;
  pending: number;
  pendingWithoutAmount: number;
  updatedAt: string;
};

export function getAsaasSellerFinance(signal?: AbortSignal) {
  return request<AsaasSellerFinance>('/api/asaas/seller-finance', { cache: 'no-store', signal });
}

export type WithdrawalStatus = 'requested' | 'processing' | 'done' | 'failed' | 'cancelled';

export interface SellerWithdrawal {
  id: number;
  value: number;
  status: WithdrawalStatus;
  pixKey: string;
  failureReason: string | null;
  requestedAt: string;
  completedAt: string | null;
}

export type PixKeyType = 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP';
export type WithdrawalDestination = 'pix_key' | 'account_holder';

export interface SellerWithdrawalsData {
  accountReady: boolean;
  pixKey: { masked: string; type: PixKeyType } | null;
  /** CPF/CNPJ do titular da conta Asaas, disponível como destino de saque. */
  accountHolder: { masked: string; type: 'CPF' | 'CNPJ' } | null;
  minValue: number;
  totals: { withdrawn: number; inProgress: number };
  withdrawals: SellerWithdrawal[];
}

/** Histórico de saques do vendedor (o servidor atualiza os pendentes junto ao Asaas). */
export function getSellerWithdrawals(signal?: AbortSignal) {
  return request<SellerWithdrawalsData>('/api/asaas/withdrawals', { cache: 'no-store', signal });
}

/** Pede um saque via Pix para a chave do perfil. Exige a senha da conta. */
export function requestSellerWithdrawal(valueCents: number, password: string, destination: WithdrawalDestination) {
  return request<{ success: boolean; data: SellerWithdrawal }>('/api/asaas/withdrawals', {
    method: 'POST',
    body: JSON.stringify({ value_cents: valueCents, password, destination }),
  });
}

/** Cadastra ou troca a chave Pix de saque. Exige a senha da conta. */
export function updateWithdrawalPixKey(pixKey: string, password: string) {
  return request<{ success: boolean; data: { masked: string; type: PixKeyType } }>('/api/asaas/withdrawals/pix-key', {
    method: 'PUT',
    body: JSON.stringify({ pix_key: pixKey, password }),
  });
}

export type PlatformFinancePeriod = '7d' | '30d' | '90d' | '365d' | 'all';

export interface PlatformFinanceData {
  period: PlatformFinancePeriod;
  generatedAt: string;
  mainAccountBalance: number | null;
  totals: {
    orders: number;
    gross: number;
    platformRevenue: number;
    sellersShare: number;
    averageTicket: number;
    refunds: number;
    refunded: number;
    withdrawn: number;
    activeSellers: number;
  };
  daily: { date: string; gross: number; platformRevenue: number }[];
  sellers: {
    sellerId: number;
    username: string;
    avatarUrl: string | null;
    orders: number;
    gross: number;
    platformFee: number;
    sellerAmount: number;
    refunded: number;
    withdrawn: number;
  }[];
}

/** Resumo financeiro da plataforma (somente Master/admin). */
export function getPlatformFinance(period: PlatformFinancePeriod, signal?: AbortSignal) {
  return request<PlatformFinanceData>(`/api/asaas/platform-finance?period=${period}`, { cache: 'no-store', signal });
}

export async function getSellerSales(): Promise<{ success: boolean; data: OrderItem[] }> {
  return request<{ success: boolean; data: OrderItem[] }>('/api/orders/sales', {
    method: 'GET',
  });
}

/**
 * Consulta as notificações de vendas do criador autenticado
 */
export async function getNotifications(): Promise<{ success: boolean; data: Notification[] }> {
  return request<{ success: boolean; data: Notification[] }>('/api/notifications', {
    method: 'GET',
  });
}

/**
 * Marca uma notificação como lida
 */
export async function markNotificationAsRead(id: number): Promise<{ success: boolean }> {
  return request<{ success: boolean }>(`/api/notifications/${id}/read`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
}

/**
 * Marca todas as notificações como lidas
 */
export async function markAllNotificationsAsRead(): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/api/notifications/read-all', {
    method: 'PATCH',
    body: JSON.stringify({}),
  });
}

export interface SellerAnalytics {
  totalOrders: number;
  totalItems: number;
  totalRevenue: number;
  totalPlatformFee?: number;
  totalNetRevenue?: number;
  platformFeeRate?: number;
  totalRobux?: number;
  averageTicket: number;
  bestSellers: Array<{
    productId: number;
    title: string;
    thumbnailUrl?: string | null;
    assetType: string;
    price: number;
    totalQuantity: number;
    totalRevenue: number;
    totalRobux?: number;
    orderCount: number;
    percentage: number;
  }>;
  salesByDate: Array<{
    date: string;
    revenue: number;
    robux?: number;
    orders: number;
    items: number;
  }>;
  salesByCategory: Array<{
    category: string;
    count: number;
    revenue: number;
  }>;
  recentSales: OrderItem[];
}

/**
 * Retorna as estatísticas consolidadas de vendas, gráficos de receita e produtos mais vendidos
 */
export async function getSellerAnalytics(): Promise<{ success: boolean; data: SellerAnalytics }> {
  return request<{ success: boolean; data: SellerAnalytics }>('/api/orders/seller-analytics', {
    method: 'GET',
  });
}

/**
 * Consulta os dados do perfil do usuário/vendedor
 */
export async function getProfile(userId?: number): Promise<{ success: boolean; data: User }> {
  const url = userId ? `/api/auth/profile/${userId}` : '/api/auth/me';
  return request<{ success: boolean; data: User }>(url, { method: 'GET' });
}

/**
 * Atualiza os dados cadastrais e de vendedor do usuário autenticado
 */
export async function updateProfile(
  data: Partial<User>
): Promise<{ success: boolean; data: User; message: string }> {
  return request<{ success: boolean; data: User; message: string }>('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export interface Review {
  review_id: number;
  seller_id: number;
  buyer_id: number;
  product_id?: number | null;
  rating: number;
  comment?: string | null;
  created_at: string;
  updated_at: string;
  buyer?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
  } | null;
  product?: {
    item_id: number;
    title: string;
    thumbnail_url?: string | null;
  } | null;
}

export interface SellerProfileData {
  seller: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    banner_url?: string | null;
    bio?: string | null;
    role: string;
    status: string;
    roblox_user_id?: string | null;
    roblox_profile_url?: string | null;
    created_at: string;
  };
  products: Product[];
  stats: {
    total_products: number;
    total_sales: number;
    average_rating: number;
    total_reviews: number;
  };
  reviews: Review[];
}

/**
 * Consulta o perfil público completo do vendedor, incluindo produtos anunciados e avaliações
 */
export async function getSellerProfile(
  sellerId: string | number
): Promise<{ success: boolean; data: SellerProfileData }> {
  return request<{ success: boolean; data: SellerProfileData }>(`/api/auth/seller/${sellerId}`, {
    method: 'GET',
  });
}

export interface ClientChatInfo {
  user_id: number;
  username: string;
  /** Visível apenas para o master. */
  email?: string;
  avatar_url?: string | null;
  role: string;
  status: string;
  bio?: string | null;
  created_at: string;
  stats: {
    orders_count: number;
    total_spent: number;
    custom_orders_count: number;
  };
}

/**
 * Consulta informações e histórico de compras do cliente ativo no chat
 */
export async function getClientChatInfo(
  clientId: number
): Promise<{ success: boolean; data: ClientChatInfo }> {
  return request<{ success: boolean; data: ClientChatInfo }>(`/api/chat/client-info/${clientId}`, {
    method: 'GET',
  });
}

export interface PlatformSettingsData {
  id: number;
  setting_key: string;
  fee_amount_cents: number;
  is_active: boolean;
  description?: string | null;
  updated_by_user_id?: number | null;
  created_at: string;
  updated_at: string;
}

export async function getPlatformSettings(): Promise<{ success: boolean; data: PlatformSettingsData }> {
  return request<{ success: boolean; data: PlatformSettingsData }>('/api/settings', {
    method: 'GET',
  });
}

/** Taxa fixa da plataforma em vigor (pública), cobrada do cliente uma vez por pedido. */
export async function getPlatformFee(): Promise<{ success: boolean; data: { fee_amount_cents: number } }> {
  return request<{ success: boolean; data: { fee_amount_cents: number } }>('/api/settings/fee', {
    method: 'GET',
  });
}

export async function updatePlatformSettings(
  fee_amount_cents: number
): Promise<{ success: boolean; data: PlatformSettingsData; message: string }> {
  return request<{ success: boolean; data: PlatformSettingsData; message: string }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ fee_amount_cents }),
  });
}

/**
 * Envia uma avaliação de comprador para o vendedor
 */
export async function createSellerReview(
  sellerId: string | number,
  payload: { rating: number; comment?: string; product_id?: number }
): Promise<{ success: boolean; message: string; data: Review }> {
  return request<{ success: boolean; message: string; data: Review }>(`/api/auth/seller/${sellerId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Cria uma sessão de checkout do Stripe e retorna a URL de redirecionamento segura
 */
export async function createStripeCheckoutSession(payload: {
  items: Array<{ product_id: number; quantity: number }>;
  success_url?: string;
  cancel_url?: string;
}): Promise<{
  success: boolean;
  message: string;
  data: { url: string | null; sessionId: string };
}> {
  return request<{
    success: boolean;
    message: string;
    data: { url: string | null; sessionId: string };
  }>('/api/stripe/create-checkout-session', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Confirma o status de uma sessão de checkout do Stripe após o retorno do comprador e cria o pedido oficial
 */
export async function verifyStripeSession(
  sessionId: string
): Promise<{
  success: boolean;
  message: string;
  data: Order;
}> {
  return request<{
    success: boolean;
    message: string;
    data: Order;
  }>('/api/stripe/verify-session', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId }),
  });
}

/**
 * Solicita o reembolso no provedor que processou a compra.
 */
export async function requestOrderRefund(payload: {
  order_id: number;
  reason: string;
}, provider: 'asaas' | 'stripe' = 'stripe'): Promise<{
  success: boolean;
  message: string;
  data: Order;
}> {
  return request<{
    success: boolean;
    message: string;
    data: Order;
  }>(`/api/${provider}/refund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Registra o download dos arquivos 3D do pedido, revogando o direito ao reembolso
 */
export async function markOrderDownloaded(
  orderId: number,
  orderItemId?: number
): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>(`/api/orders/${orderId}/mark-downloaded`, {
    method: 'POST',
    body: JSON.stringify({ order_item_id: orderItemId }),
  });
}

/**
 * Cria uma sessão Stripe Connect para o formulário de recebimento no perfil
 */
export async function createStripeConnectAccountSession(): Promise<{ clientSecret: string; publishableKey: string }> {
  const response = await request<{ success: boolean; data: { clientSecret: string; publishableKey: string } }>(
    '/api/stripe/connect/account-session',
    { method: 'POST', cache: 'no-store' }
  );
  if (!response?.success || !response.data?.clientSecret || !response.data.publishableKey) {
    throw new Error('Não foi possível iniciar o cadastro de recebimento.');
  }
  return response.data;
}

export async function createStripeConnectAccount(): Promise<{
  success: boolean;
  message: string;
  data: { accountId: string; onboardingUrl: string };
}> {
  return request<{
    success: boolean;
    message: string;
    data: { accountId: string; onboardingUrl: string };
  }>('/api/stripe/connect/account', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export interface AsaasSellerStatus {
  state: 'unconfigured' | 'initializing' | 'needs_support' | 'pending' | 'approved';
  bankStatus?: string;
  documents?: Array<{
    id: string;
    type?: string;
    status: string;
    description: string;
    onboardingUrl: string | null;
    upload: boolean;
  }>;
}

export function getAsaasSellerStatus(signal?: AbortSignal) {
  return request<AsaasSellerStatus>('/api/asaas/seller-account', { cache: 'no-store', signal });
}

export function createAsaasSellerAccount(data: {
  name: string;
  cpfCnpj: string;
  mobilePhone: string;
  incomeValue: number;
  address: string;
  addressNumber: string;
  complement?: string;
  province: string;
  postalCode: string;
  birthDate?: string;
  companyType?: string;
}) {
  return request<AsaasSellerStatus>('/api/asaas/seller-account', { method: 'POST', body: JSON.stringify(data) });
}

export function uploadAsaasSellerDocument(id: string, file: File) {
  const body = new FormData();
  body.set('file', file);
  return request<{ success: boolean }>('/api/asaas/seller-account/documents/' + encodeURIComponent(id), { method: 'POST', body });
}

export interface IStripeConnectStatusData {
  hasAccount: boolean;
  accountId?: string | null;
  status: string;
  transfersEnabled?: boolean;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
  disabledReason?: string | null;
  requirementsDetails?: string | null;
}

/**
 * Consulta o status da conta Stripe Connect do criador
 */
export async function getStripeConnectStatus(): Promise<{
  success: boolean;
  data: IStripeConnectStatusData;
}> {
  return request<{
    success: boolean;
    data: IStripeConnectStatusData;
  }>('/api/stripe/connect/status', {
    method: 'GET',
  });
}

/**
 * Sincroniza e atualiza o status da conta Stripe Connect do criador
 */
export async function syncStripeConnectStatus(): Promise<{
  success: boolean;
  message: string;
  data: IStripeConnectStatusData;
}> {
  return request<{
    success: boolean;
    message: string;
    data: IStripeConnectStatusData;
  }>('/api/stripe/connect/sync', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/**
 * Desconecta a conta Stripe Connect do criador para permitir conectar uma nova
 */
export async function disconnectStripeConnectAccount(): Promise<{
  success: boolean;
  message: string;
}> {
  return request<{
    success: boolean;
    message: string;
  }>('/api/stripe/connect/disconnect', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/* =========================================================================
 * MÓDULO HERO PAGE DA LOJA (Tabela store_hero)
 * ========================================================================= */

export type HeroLayoutMode = 'side_image' | 'banner_background';
export type HeroTextAlign = 'left' | 'center' | 'right';

export interface HeroSlideItem {
  showText?: boolean;
  tag?: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  buttonLink?: string;
  secondaryText?: string;
  secondaryLink?: string;
  image?: string;
  banner?: string;
  badge?: string;
  layoutMode?: HeroLayoutMode;
  textAlign?: HeroTextAlign;
  overlayOpacity?: number;
}

export interface StoreHero {
  id: number;
  title: string;
  subtitle?: string | null;
  tag?: string | null;
  badge?: string | null;
  button_text?: string | null;
  button_link?: string | null;
  secondary_text?: string | null;
  secondary_link?: string | null;
  layout_mode: HeroLayoutMode;
  banner_url?: string | null;
  image_url?: string | null;
  text_align: HeroTextAlign;
  overlay_opacity: number;
  is_active: boolean;
  slides_json?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateStoreHeroPayload {
  title?: string;
  subtitle?: string | null;
  tag?: string | null;
  badge?: string | null;
  button_text?: string | null;
  button_link?: string | null;
  secondary_text?: string | null;
  secondary_link?: string | null;
  layout_mode?: HeroLayoutMode;
  banner_url?: string | null;
  image_url?: string | null;
  text_align?: HeroTextAlign;
  overlay_opacity?: number;
  is_active?: boolean;
  slides_json?: string | null;
}

/**
 * Puxa as configurações atuais da Hero Page (público / cliente)
 */
export async function getStoreHero(): Promise<{ success: boolean; data: StoreHero }> {
  return request<{ success: boolean; data: StoreHero }>('/api/hero', {
    method: 'GET',
  });
}

/**
 * Salva as alterações completas da Hero Page (apenas Master / Admin)
 */
export async function updateStoreHero(
  payload: UpdateStoreHeroPayload
): Promise<{ success: boolean; data: StoreHero; message: string }> {
  return request<{ success: boolean; data: StoreHero; message: string }>('/api/hero/admin', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/**
 * MÓDULO DE PEDIDOS PERSONALIZADOS UGC & CHAT
 */
export interface BackendCustomOrder {
  custom_order_id: number;
  buyer_id: number;
  seller_id: number;
  product_id?: number | null;
  title: string;
  category: string;
  description: string;
  budget?: number | null;
  currency: string;
  deadline_days?: number | null;
  reference_images?: string[] | null;
  contact_method?: string | null;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';
  seller_notes?: string | null;
  created_at: string;
  updated_at: string;
  buyer?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    email: string;
  };
  seller?: {
    user_id: number;
    username: string;
    avatar_url?: string | null;
    email: string;
  };
}

export async function createBackendCustomOrder(payload: {
  seller_id: number;
  product_id?: number;
  title: string;
  category?: string;
  description: string;
  budget?: number;
  currency?: string;
  deadline_days?: number;
  reference_images?: string[];
}): Promise<{ success: boolean; data: BackendCustomOrder; message?: string }> {
  return request<{ success: boolean; data: BackendCustomOrder; message?: string }>(
    '/api/custom-orders',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function getSellerBackendCustomOrders(): Promise<{
  success: boolean;
  data: BackendCustomOrder[];
}> {
  return request<{ success: boolean; data: BackendCustomOrder[] }>(
    '/api/custom-orders/seller-orders',
    { method: 'GET' }
  );
}

export async function updateBackendCustomOrderStatus(
  id: number,
  status: string,
  seller_notes?: string
): Promise<{ success: boolean; data: BackendCustomOrder; message?: string }> {
  return request<{ success: boolean; data: BackendCustomOrder; message?: string }>(
    `/api/custom-orders/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, seller_notes }),
    }
  );
}

/**
 * MÓDULO DE CHAT EM TEMPO REAL ESTILO WHATSAPP (Sincronizado via Servidor Fastify)
 */
export interface SendChatMessagePayload {
  conversation_id: string;
  sender_id: number;
  sender_name: string;
  sender_role: 'buyer' | 'seller';
  receiver_id?: number;
  receiver_name?: string;
  text?: string;
  attachments?: Array<{
    id: string;
    type: 'image' | 'file';
    url: string;
    name: string;
    format?: string;
    size?: number;
  }>;
  proposal?: unknown;
}

export async function getBackendChatMessages<T = unknown>(
  conversationId: string
): Promise<{ success: boolean; data: T[] }> {
  return request<{ success: boolean; data: T[] }>(
    `/api/chat/messages/${conversationId}`,
    { method: 'GET' }
  );
}

export async function sendBackendChatMessage<T = unknown>(
  payload: SendChatMessagePayload
): Promise<{ success: boolean; data: T; message: string }> {
  return request<{ success: boolean; data: T; message: string }>(
    '/api/chat/messages',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function getBackendChatConversations<T = unknown>(
  userId?: number
): Promise<{ success: boolean; data: T[] }> {
  const query = userId ? `?user_id=${userId}` : '';
  return request<{ success: boolean; data: T[] }>(
    `/api/chat/conversations${query}`,
    { method: 'GET' }
  );
}

export async function updateBackendChatProposal(
  conversationId: string,
  proposalId: string,
  status: string
): Promise<{ success: boolean; data: { updated: boolean; status?: import('@/components/seller/chat/types').CustomOrderProposal['status'] }; message: string }> {
  return request(
    `/api/chat/proposals/${conversationId}/${proposalId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function deleteBackendChatConversation(
  conversationId: string
): Promise<{ success: boolean; data: { deleted: boolean }; message: string }> {
  return request<{ success: boolean; data: { deleted: boolean }; message: string }>(
    `/api/chat/conversations/${conversationId}`,
    { method: 'DELETE' }
  );
}

export async function changeBackendChatProposal(
  conversationId: string,
  proposalId: string,
  details?: import('@/components/seller/chat/types').CustomOrderProposal,
): Promise<{ success: boolean }> {
  return request(`/api/chat/proposals/${encodeURIComponent(conversationId)}/${encodeURIComponent(proposalId)}/details`, details
    ? { method: 'PATCH', body: JSON.stringify(details) }
    : { method: 'DELETE' });
}







export async function startProposalCheckout(proposalId: string, stage: 'deposit' | 'balance'): Promise<void> {
  const response = await request<{ data: { url: string } }>(
    `/api/chat/proposals/${encodeURIComponent(proposalId)}/checkout/${stage}`,
    { method: 'POST' }
  );
  window.location.assign(response.data.url);
}

export async function verifyAsaasProposalPayment(proposalId: string, stage: 'deposit' | 'balance'): Promise<void> {
  await request(`/api/chat/proposals/${encodeURIComponent(proposalId)}/verify-asaas/${stage}`, { method: 'POST' });
}

export async function verifyProposalCheckout(sessionId: string): Promise<void> {
  await request('/api/chat/proposals/verify-payment', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}

export type PartnerType = 'creator' | 'brand' | 'agency' | 'other';
export type PartnershipStatus = 'new' | 'contacting' | 'approved' | 'rejected';

export interface PartnershipRequest {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  partner_type: PartnerType;
  link: string | null;
  status: PartnershipStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export async function getPartnershipRequests(): Promise<PartnershipRequest[]> {
  const response = await request<{ data: PartnershipRequest[] }>('/api/partnerships');
  return response.data;
}

export async function updatePartnershipRequest(
  id: number,
  data: { status?: PartnershipStatus; admin_notes?: string | null },
): Promise<PartnershipRequest> {
  const response = await request<{ data: PartnershipRequest }>(`/api/partnerships/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
  return response.data;
}

export async function deletePartnershipRequest(id: number): Promise<void> {
  const response = await request<{ success: boolean }>(`/api/partnerships/${id}`, { method: 'DELETE' });
  if (!response?.success) throw new Error('O servidor não confirmou a exclusão da proposta.');
}

export async function submitPartnershipRequest(data: {
  name: string;
  email: string;
  phone?: string;
  message: string;
  partner_type?: PartnerType;
  link?: string;
}): Promise<void> {
  const response = await request<{ success: boolean }>('/api/partnerships', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  if (!response?.success) throw new Error('O servidor não confirmou o envio da proposta.');
}
