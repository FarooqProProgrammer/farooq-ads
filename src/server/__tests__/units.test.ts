import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { createAccessToken, hashPassword, parseExpiresIn, verifyAuthHeader, verifyPassword } from '@/server/auth';
import { getSettings } from '@/server/config';
import { closeDb, getDb } from '@/server/db';
import { daysInPeriod, parsePeriod, safeRoas } from '@/server/services/dashboard';
import { runFullSync } from '@/server/services/data-sync';
import { HttpError, errorResponse, parseBody, parseQuery, route, json } from '@/server/http';
import { isFeatureSlug } from '@/server/features';
import { resetDb } from '@/test/api-helpers';

afterEach(() => vi.unstubAllEnvs());

describe('auth helpers', () => {
  it('parses expiry strings', () => {
    expect(parseExpiresIn('7d')).toBe(604800);
    expect(parseExpiresIn('12h')).toBe(43200);
    expect(parseExpiresIn('30m')).toBe(1800);
    expect(parseExpiresIn('45s')).toBe(45);
    expect(parseExpiresIn('garbage')).toBe(604800);
  });

  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('secret123');
    expect(hash).not.toContain('secret123');
    expect(await verifyPassword('secret123', hash)).toBe(true);
    expect(await verifyPassword('other', hash)).toBe(false);
  });

  it('round-trips tokens and rejects malformed or foreign ones', async () => {
    const token = await createAccessToken({ userId: 'u1', email: 'a@b.co', role: 'ADMIN' });
    expect(await verifyAuthHeader(`Bearer ${token}`)).toEqual({ userId: 'u1', email: 'a@b.co', role: 'ADMIN' });
    expect(await verifyAuthHeader(null)).toBeNull();
    expect(await verifyAuthHeader('Basic abc')).toBeNull();
    expect(await verifyAuthHeader('Bearer nope')).toBeNull();

    vi.stubEnv('JWT_SECRET', 'a-different-secret');
    expect(await verifyAuthHeader(`Bearer ${token}`)).toBeNull();
  });

  it('rejects expired tokens', async () => {
    vi.stubEnv('JWT_EXPIRES_IN', '1s');
    const token = await createAccessToken({ userId: 'u1', email: 'a@b.co', role: 'USER' });
    vi.stubEnv('JWT_EXPIRES_IN', '7d');
    await new Promise((r) => setTimeout(r, 2100));
    expect(await verifyAuthHeader(`Bearer ${token}`)).toBeNull();
  });
});

describe('config', () => {
  it('builds the database URL from parts, escaping credentials', () => {
    vi.stubEnv('DB_PASSWORD', 'p@ss/word');
    expect(getSettings().databaseUrl).toBe('postgresql://omniads:p%40ss%2Fword@localhost:5432/omniads');
  });

  it('prefers DATABASE_URL and coerces booleans', () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://x/y');
    vi.stubEnv('AUTO_MIGRATE', 'off');
    vi.stubEnv('AI_MOCK_MODE', 'YES');
    const s = getSettings();
    expect(s.databaseUrl).toBe('postgresql://x/y');
    expect(s.AUTO_MIGRATE).toBe(false);
    expect(s.AI_MOCK_MODE).toBe(true);
  });
});

describe('dashboard helpers', () => {
  it('maps periods to days and ranges', () => {
    expect(daysInPeriod('7d')).toBe(7);
    expect(daysInPeriod('unknown')).toBe(30);
    const { start, end } = parsePeriod('today');
    expect(start.getUTCHours()).toBe(0);
    expect(end.getTime()).toBeGreaterThanOrEqual(start.getTime());
    const week = parsePeriod('7d');
    expect(Math.round((week.end.getTime() - week.start.getTime()) / 86_400_000)).toBe(7);
  });

  it('avoids dividing by zero', () => {
    expect(safeRoas(100, 0)).toBe(0);
    expect(safeRoas(300, 100)).toBe(3);
  });
});

describe('http helpers', () => {
  const req = (body?: string, url = 'http://localhost/x?n=3') =>
    new NextRequest(url, { method: 'POST', body, headers: { 'content-type': 'application/json' } });

  it('renders HttpError, ZodError and unexpected errors', async () => {
    expect((await errorResponse(new HttpError(418, 'teapot')).json()).detail).toBe('teapot');
    const zodErr = z.object({ a: z.string() }).safeParse({}).error!;
    const res = errorResponse(zodErr);
    expect(res.status).toBe(422);
    expect((await res.json()).detail[0].loc).toEqual(['a']);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const boom = errorResponse(new Error('kaboom'));
    expect(boom.status).toBe(500);
    expect(await boom.json()).toEqual({ detail: 'Internal server error' });
    spy.mockRestore();
  });

  it('parses bodies and queries', async () => {
    const schema = z.object({ a: z.string().default('dflt') });
    expect(await parseBody(req('{"a":"x"}'), schema)).toEqual({ a: 'x' });
    expect(await parseBody(req('not json'), schema)).toEqual({ a: 'dflt' });
    expect(parseQuery(req(), z.object({ n: z.coerce.number() }))).toEqual({ n: 3 });
  });

  it('route() turns thrown errors into responses and allows public routes', async () => {
    const boom = route(() => {
      throw new HttpError(409, 'conflict');
    }, { auth: 'public' });
    const r = await boom(new NextRequest('http://localhost/x'), { params: Promise.resolve({}) });
    expect(r.status).toBe(409);

    const ok = route(({ user }) => json({ anon: user === null }), { auth: 'public' });
    expect((await (await ok(new NextRequest('http://localhost/x'), { params: Promise.resolve({}) })).json()).anon).toBe(true);
  });
});

describe('feature slugs', () => {
  it('knows registered slugs only', () => {
    expect(isFeatureSlug('ai-agents')).toBe(true);
    expect(isFeatureSlug('auth')).toBe(false);
  });
});

describe('data sync failure + db lifecycle', () => {
  it('reconnects after closeDb()', async () => {
    await getDb();
    await closeDb();
    await resetDb(); // opens a fresh in-memory database
    const db = await getDb();
    expect(await runFullSync(db)).toMatchObject({ campaigns: 3, products: 2 });
    await resetDb();
  });

  it('coerces unknown AI recommendation types to BUDGET_SHIFT during sync', async () => {
    const aiCore = await import('@/server/services/ai-core');
    await resetDb();
    const spy = vi
      .spyOn(aiCore.aiCoreClient, 'generateRecommendations')
      .mockResolvedValue([{ type: 'NOT_A_TYPE' as never, title: 't', description: 'd' }]);
    const db = await getDb();
    expect((await runFullSync(db)).recommendationsCreated).toBe(1);
    spy.mockRestore();
    await resetDb();
  });
});
