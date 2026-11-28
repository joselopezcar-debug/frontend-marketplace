import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function parseJwt(token: string) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('token')?.value;
  const user = token ? parseJwt(token) : null;

  const isAuthPage = pathname === '/login' || pathname === '/register';

  // Si no tiene sesión e intenta entrar a rutas protegidas ("/", "/products/...", "/admin")
  if (!user && !isAuthPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Si ya inició sesión e intenta volver a /login o /register
  if (user && isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Matriz de roles: CUSTOMER no puede acceder a /admin
  if (pathname.startsWith('/admin') && user?.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/products/:path*', '/admin/:path*', '/login', '/register'],
};