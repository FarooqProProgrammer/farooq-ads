import { NextResponse, type NextRequest } from 'next/server';

const COOKIE = 'omniads_session';
const PUBLIC = ['/login', '/register', '/health'];

/**
 * Cheap gate for pages: no cookie -> /login. The API verifies the signed token itself on every call,
 * so a forged cookie only reaches the (empty) page shell, never data.
 */
export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const hasSession = !!req.cookies.get(COOKIE)?.value;

  if (!isPublic && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'],
};
