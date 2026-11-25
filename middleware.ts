import { NextResponse } from 'next/server';
import { withAuth, type NextRequestWithAuth } from 'next-auth/middleware';
import { ROLE_HOME } from '@/src/lib/constants';

const roleByPrefix: Record<string, string> = {
  '/customer': 'CUSTOMER',
  '/staff': 'STAFF',
  '/admin': 'ADMIN'
};

export default withAuth(
  function middleware(request: NextRequestWithAuth) {
    const { pathname, search } = request.nextUrl;
    const prefix = Object.keys(roleByPrefix).find(
      (value) => pathname === value || pathname.startsWith(`${value}/`)
    );

    if (!prefix) return NextResponse.next();

    const token = request.nextauth.token;
    if (!token) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    const tokenUser = token.user as { role?: unknown } | undefined;
    const role =
      typeof token.role === 'string'
        ? token.role
        : typeof tokenUser?.role === 'string'
          ? tokenUser.role
          : 'CUSTOMER';
    if (role !== roleByPrefix[prefix]) {
      return NextResponse.redirect(new URL(ROLE_HOME[role] ?? '/login', request.url));
    }

    return NextResponse.next();
  },
  {
    pages: { signIn: '/login' },
    callbacks: {
      authorized: ({ token }) => Boolean(token)
    }
  }
);

export const config = {
  matcher: ['/customer/:path*', '/staff/:path*', '/admin/:path*']
};
