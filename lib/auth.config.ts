import type { NextAuthConfig } from 'next-auth';

/**
 * Auth configuration for Edge runtime (middleware)
 * This file must not import any Node.js modules
 */
export const authConfig = {
  pages: {
    signIn: '/login',
    signOut: '/login',
    error: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      // Public routes that don't require authentication
      const publicRoutes = ['/', '/login', '/signup'];
      const isPublicRoute =
        publicRoutes.some((route) => pathname.startsWith(route)) ||
        pathname.startsWith('/api/auth') ||
        pathname.startsWith('/portfolio/');

      // Allow access to public routes
      if (isPublicRoute) {
        // Redirect authenticated users away from auth pages
        if (isLoggedIn && (pathname === '/login' || pathname === '/signup')) {
          return Response.redirect(new URL('/dashboard', nextUrl));
        }
        return true;
      }

      // Require authentication for protected routes
      if (!isLoggedIn) {
        const loginUrl = new URL('/login', nextUrl);
        loginUrl.searchParams.set('callbackUrl', pathname);
        return Response.redirect(loginUrl);
      }

      return true;
    },
  },
  providers: [], // Providers will be added in auth.ts
} satisfies NextAuthConfig;
