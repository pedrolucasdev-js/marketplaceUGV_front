import { NextResponse, type NextRequest } from 'next/server';
import { canAccessPrivateRoute, type RouteUser } from '@/lib/private-routes';

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get('ugc_auth_token')?.value;
  const login = () => {
    const url = new URL('/auth/login', request.url);
    url.searchParams.set('redirect', pathname + search);
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete('ugc_auth_token');
    return response;
  };
  if (!token) return login();

  try {
    const api = process.env.API_INTERNAL_URL?.replace(/\/$/, '') ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3333';
    const session = await fetch(`${api}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if ([401, 403, 404].includes(session.status)) return login();
    if (!session.ok) throw new Error('Falha ao validar sessão');

    const { data } = await session.json() as { data?: RouteUser };
    if (!data || data.status !== 'active' || !canAccessPrivateRoute('/client/home', data)) return login();
    if (!canAccessPrivateRoute(pathname, data)) {
      return NextResponse.redirect(new URL(data.role === 'buyer' ? '/client/home' : '/admin/dashboard', request.url));
    }
    return NextResponse.next();
  } catch {
    return new NextResponse('Não foi possível validar sua sessão. Tente novamente em instantes.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/client/pedidos/:path*',
    '/client/perfil/:path*',
    '/client/carrinho/:path*',
    '/client/favoritos/:path*',
    '/client/mensagens/:path*',
    '/parcerias',
  ],
};
