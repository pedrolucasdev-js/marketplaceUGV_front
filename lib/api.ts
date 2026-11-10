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
  if (!url) return '';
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
    token?: string;
  }
): string {
  const params = new URLSearchParams();
  const token =
    options?.token ||
    (typeof window !== 'undefined' ? localStorage.getItem('ugc_auth_token') : null);

  if (token) {
    params.set('token', token);
  }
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
  } catch {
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

/**
 * Salva a sessão do usuário no localStorage e cookies
 */
export function setAuthSession(authData: AuthSuccessData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('ugc_auth_token', authData.token);
  localStorage.setItem('ugc_auth_user', JSON.stringify(authData.user));
  document.cookie = `ugc_auth_token=${authData.token}; path=/; max-age=86400; SameSite=Lax`;
  document.cookie = `ugc_auth_role=${authData.user.role}; path=/; max-age=86400; SameSite=Lax`;
  document.cookie = `ugc_auth_masterrole=${authData.user.masterrole ? 'true' : 'false'}; path=/; max-age=86400; SameSite=Lax`;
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

export interface Category {
  category_id: number;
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
  asset_type: string;
  description?: string | null;
  icon_url?: string | null;
  status?: string;
}

export interface UpdateCategoryPayload extends Partial<CreateCategoryPayload> { }

export async function getCategories(params?: {
  search?: string;
  asset_type?: string;
  status?: string;
}): Promise<{ success: boolean; data: Category[] }> {
  const query = new URLSearchParams();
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

export async function deleteCategory(id: number): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}

/* =========================================================================
 * MÓDULO DE UPLOAD DE ARQUIVOS (Imagens e Modelos 3D Digitais)
 * ========================================================================= */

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
  const formData = new FormData();
  formData.append('file', file);

  const res = await request<{
    success: boolean;
    data: ImageUploadResult;
    message: string;
  }>('/api/upload/image', {
    method: 'POST',
    body: formData,
  });

  return res.data;
}

export async function uploadImages(files: File[]): Promise<ImageUploadResult[]> {
  if (!files || files.length === 0) return [];

  try {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    const res = await request<{
      success: boolean;
      data: { images: ImageUploadResult[]; total: number };
      message: string;
    }>('/api/upload/images', {
      method: 'POST',
      body: formData,
    });

    if (res.data?.images && res.data.images.length > 0) {
      return res.data.images;
    }
  } catch {
    // Fallback to sequential uploads
  }

  const results: ImageUploadResult[] = [];
  for (const file of files) {
    try {
      const single = await uploadImage(file);
      results.push(single);
    } catch { }
  }
  return results;
}

export async function uploadModel3D(file: File): Promise<Model3DUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await request<{
    success: boolean;
    data: Model3DUploadResult;
    message: string;
  }>('/api/upload/model-3d', {
    method: 'POST',
    body: formData,
  });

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
export async function uploadModels3D(files: File[]): Promise<Product3DFile[]> {
  if (!files || files.length === 0) return [];

  try {
    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    const res = await request<{
      success: boolean;
      data: { files: Product3DFile[]; total: number };
      message: string;
    }>('/api/upload/models-3d', {
      method: 'POST',
      body: formData,
    });

    if (res.data?.files && res.data.files.length > 0) {
      return res.data.files;
    }
  } catch {
    // Fallback sequencial
  }

  const results: Product3DFile[] = [];
  for (const file of files) {
    try {
      const single = await uploadModel3D(file);
      results.push(single);
    } catch { }
  }
  return results;
}

/* =========================================================================
 * MÓDULO DE PRODUTOS UGC COM SUPORTE A FOTOS EM MÚLTIPLOS ÂNGULOS E 3D
 * ========================================================================= */

export type AssetType = 'hat' | 'shirt' | 'pants' | 'accessory' | 'gear' | 'other' | string;
export type ProductStatus = 'draft' | 'pending_review' | 'published' | 'rejected' | 'archived';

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
  model_3d_url?: string | null;
  model_3d_filename?: string | null;
  model_3d_format?: string | null;
  model_3d_filesize?: number | null;
  model_3d_files?: Product3DFile[] | null;
  status?: ProductStatus;
  tags?: string[] | string | null;
}

export interface UpdateProductPayload extends Partial<CreateProductPayload> { }

export async function getProducts(params?: ProductQueryParams): Promise<ProductListResponse> {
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
  return request<ProductListResponse>(endpoint, { method: 'GET' });
}

export async function getProductById(id: number): Promise<SingleProductResponse> {
  return request<SingleProductResponse>(`/api/products/${id}`, { method: 'GET' });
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
    buyer?: {
      user_id: number;
      username: string;
      email: string;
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
  email: string;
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
  fee_percentage: number;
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

export async function updatePlatformSettings(
  fee_percentage: number
): Promise<{ success: boolean; data: PlatformSettingsData; message: string }> {
  return request<{ success: boolean; data: PlatformSettingsData; message: string }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ fee_percentage }),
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
 * Consulta a chave pública da Stripe configurada no backend
 */
export async function getStripeConfig(): Promise<{
  success: boolean;
  data: { publishableKey: string };
}> {
  return request<{ success: boolean; data: { publishableKey: string } }>('/api/stripe/config', {
    method: 'GET',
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
 * Solicita e processa o reembolso de um pedido via Stripe
 */
export async function requestOrderRefund(payload: {
  order_id: number;
  reason: string;
}): Promise<{
  success: boolean;
  message: string;
  data: Order;
}> {
  return request<{
    success: boolean;
    message: string;
    data: Order;
  }>('/api/stripe/refund', {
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
 * Cria ou recupera a conta Stripe Connect e gera link de onboarding para criador
 */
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
): Promise<{ success: boolean; data: { updated: boolean }; message: string }> {
  return request<{ success: boolean; data: { updated: boolean }; message: string }>(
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







export async function startProposalCheckout(proposalId: string, stage: 'deposit' | 'balance'): Promise<void> {
  const response = await request<{ data: { url: string } }>(
    `/api/chat/proposals/${encodeURIComponent(proposalId)}/checkout/${stage}`,
    { method: 'POST' }
  );
  window.location.assign(response.data.url);
}

export async function verifyProposalCheckout(sessionId: string): Promise<void> {
  await request('/api/chat/proposals/verify-payment', {
    method: 'POST',
    body: JSON.stringify({ sessionId }),
  });
}
