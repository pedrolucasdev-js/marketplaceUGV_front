export interface RouteUser {
  role: string;
  masterrole?: boolean;
  status?: string;
}

// /admin/categorias é aberta a vendedores (subcategorias); a API limita o que cada um altera.
const masterRoutes = ['/admin/banners', '/admin/cupons', '/admin/configuracoes', '/admin/hero', '/admin/parceiros', '/admin/financeiro-plataforma'];

export function canAccessPrivateRoute(pathname: string, user: RouteUser) {
  if (user.role !== 'buyer' && user.role !== 'creator' && user.role !== 'admin') return false;
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) return true;
  if (user.role === 'buyer') return false;
  const masterOnly = masterRoutes.some(route => pathname === route || pathname.startsWith(route + '/'));
  return !masterOnly || user.role === 'admin' || user.masterrole === true;
}

export function getSalesDestination(user: RouteUser) {
  return user.role === 'admin' || user.role === 'creator' ? '/admin/dashboard' : '/client/home';
}

export function getLoginDestination(user: RouteUser, redirect: string | null) {
  const fallback = getSalesDestination(user);
  if (!redirect?.startsWith('/') || redirect.startsWith('//') || /[\\\s]/.test(redirect)) return fallback;
  try {
    const target = new URL(redirect, 'https://marketplace.invalid');
    const pathname = decodeURIComponent(target.pathname).replace(/\\/g, '/');
    if (pathname.startsWith('//') || pathname === '/auth' || pathname.startsWith('/auth/') ||
        !canAccessPrivateRoute(pathname, user)) return fallback;
    return target.pathname + target.search + target.hash;
  } catch {
    return fallback;
  }
}
