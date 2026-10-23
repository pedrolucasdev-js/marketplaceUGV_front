import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('ugc_auth_token')?.value;
  const role = request.cookies.get('ugc_auth_role')?.value;

  // 1. Proteger rotas de administração (/admin/*)
  if (pathname.startsWith('/admin')) {
    if (!token) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (role === 'buyer') {
      const homeUrl = new URL('/client/home', request.url);
      homeUrl.searchParams.set('denied', 'creator_only');
      return NextResponse.redirect(homeUrl);
    }
  }

  // 2. Proteger telas pessoais do cliente (/client/pedidos, /client/perfil, /client/carrinho, /client/favoritos)
  const isProtectedClient =
    pathname.startsWith('/client/pedidos') ||
    pathname.startsWith('/client/perfil') ||
    pathname.startsWith('/client/carrinho') ||
    pathname.startsWith('/client/favoritos');

  if (isProtectedClient && !token) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Evitar acesso a telas de login/cadastro se o usuário já estiver conectado
  if (pathname.startsWith('/auth/login') || pathname.startsWith('/auth/register')) {
    if (token) {
      if (role === 'creator' || role === 'admin') {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      } else {
        return NextResponse.redirect(new URL('/client/home', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/client/pedidos/:path*',
    '/client/perfil/:path*',
    '/client/carrinho/:path*',
    '/client/favoritos/:path*',
    '/auth/login',
    '/auth/register',
  ],
};
