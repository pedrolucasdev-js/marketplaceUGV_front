/** Login e cadastro. */
import { request } from './client';
import type { AuthApiResponse, LoginPayload, RegisterPayload } from './session';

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
