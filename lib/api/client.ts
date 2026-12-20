/** Cliente HTTP base: URL da API, URLs de arquivos e a função `request` com tratamento de erros. */
import { clearAuthSession } from './session';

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

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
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
