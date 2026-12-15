import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/server/auth';
import { route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const POST = route(
  () => {
    const res = NextResponse.json({ ok: true });
    res.cookies.set({ name: SESSION_COOKIE, value: '', path: '/', maxAge: 0 });
    return res;
  },
  { auth: 'public' },
);
