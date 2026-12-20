/** Sessão do usuário no navegador (token, usuário e cookies) e tipos de autenticação. */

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
  return copy as unknown as User;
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
