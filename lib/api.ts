export interface User {
  user_id: number;
  username: string;
  email: string;
  avatar_url?: string | null;
  roblox_user_id?: string | null;
  role: 'buyer' | 'creator' | 'admin';
  status: 'active' | 'suspended' | 'banned';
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

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3333';

/**
 * Faz requisições HTTP seguras para a API do backend, com fallback automático
 * para o proxy local do Next.js caso haja bloqueios de rede.
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Anexa o token JWT se presente no localStorage
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('ugc_auth_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  // Tenta chamar diretamente a API base do backend
  const targetUrl = `${API_BASE_URL}${endpoint}`;

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      ...options,
      headers,
    });
  } catch {
    // Se a chamada direta falhar (ex: CORS de browser antigo ou porta diferente), tenta via rewrite proxy Next.js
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

  // Cookie simples para permitir validação em SSR se desejado
  document.cookie = `ugc_auth_token=${authData.token}; path=/; max-age=86400; SameSite=Lax`;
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
}
