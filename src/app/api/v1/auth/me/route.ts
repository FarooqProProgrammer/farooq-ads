import { json, route } from '@/server/http';

export const dynamic = 'force-dynamic';

export const GET = route(({ user }) => json(user));
