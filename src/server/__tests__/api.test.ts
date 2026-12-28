import { beforeEach, describe, expect, it } from 'vitest';
import { SignJWT } from 'jose';
import { createSessionToken, SESSION_COOKIE } from '@/server/auth';
import { call, resetDb, signUp } from '@/test/api-helpers';
import { getDb } from '@/server/db';
import { aiAnalyses, tasks, users } from '@/server/db/schema';
import { GET as healthGet } from '@/app/health/route';
import { GET as apiHealthGet } from '@/app/api/v1/health/route';
import { GET as me } from '@/app/api/v1/auth/me/route';
import { POST as register } from '@/app/api/v1/auth/register/route';
import { POST as login } from '@/app/api/v1/auth/login/route';
import { POST as logout } from '@/app/api/v1/auth/logout/route';
import { POST as sync } from '@/app/api/v1/sync/route';
import { GET as kpis } from '@/app/api/v1/dashboard/kpis/route';
import { GET as trends } from '@/app/api/v1/dashboard/roas-trends/route';
import { GET as summary } from '@/app/api/v1/dashboard/platform-summary/route';
import { GET as allCampaigns } from '@/app/api/v1/dashboard/campaigns/route';
import { GET as top } from '@/app/api/v1/dashboard/campaigns/top/route';
import { GET as bottom } from '@/app/api/v1/dashboard/campaigns/bottom/route';
import { GET as insight } from '@/app/api/v1/dashboard/insight/route';
import { GET as actionItems } from '@/app/api/v1/recommendations/action-items/route';
import { POST as assign } from '@/app/api/v1/recommendations/[id]/assign/route';
import { PUT as setPriority } from '@/app/api/v1/recommendations/[id]/priority/route';
import { PUT as setStatus } from '@/app/api/v1/recommendations/[id]/status/route';
import { GET as activities } from '@/app/api/v1/recommendations/[id]/activities/route';
import { POST as archive } from '@/app/api/v1/recommendations/[id]/archive/route';
import { GET as listTasks } from '@/app/api/v1/workflow/tasks/route';
import { PUT as updateTask } from '@/app/api/v1/workflow/tasks/[id]/route';
import { GET as analytics } from '@/app/api/v1/workflow/analytics/route';
import { GET as organic } from '@/app/api/v1/opportunities/organic/route';
import { GET as bundles } from '@/app/api/v1/opportunities/bundles/route';
import { GET as listAnalyses } from '@/app/api/v1/ai-analyses/route';
import { GET as getAnalysis } from '@/app/api/v1/ai-analyses/[id]/route';
import { POST as searchAnalyses } from '@/app/api/v1/ai-analyses/search/route';
import { POST as feedback } from '@/app/api/v1/ai-analyses/[id]/feedback/route';
import { GET as outcome } from '@/app/api/v1/ai-analyses/[id]/outcome/route';
import { GET as featureList, POST as featureCreate } from '@/app/api/v1/[feature]/route';
import {
  DELETE as featureDelete,
  GET as featureGet,
  PATCH as featurePatch,
  PUT as featurePut,
} from '@/app/api/v1/[feature]/[id]/route';

beforeEach(async () => {
  await resetDb();
});

describe('health', () => {
  it('serves both probes', async () => {
    expect((await call(healthGet)).body).toMatchObject({ status: 'ok', service: 'OmniAds Backend' });
    expect((await call(apiHealthGet)).status).toBe(200);
  });
});

describe('auth', () => {
  const creds = (email: string, password = 'password123') => ({ method: 'POST', body: { email, password } });

  it('registers (httpOnly session cookie), rejects duplicates and bad input, never leaks the hash', async () => {
    process.env.ADMIN_EMAILS = 'alice@omniads.io,b@omniads.io';
    const res = await call(register, creds('Alice@Omniads.io'));
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'alice@omniads.io', role: 'ADMIN' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(res.setCookie).toMatch(/HttpOnly/i);
    expect(res.setCookie).toMatch(/SameSite=lax/i);

    const db = await getDb();
    const [row] = await db.select().from(users);
    expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(row.passwordHash).not.toContain('password123');

    expect((await call(register, creds('alice@omniads.io'))).status).toBe(409);
    expect((await call(register, creds('not-an-email'))).status).toBe(422);
    expect((await call(register, creds('b@omniads.io', 'short'))).status).toBe(422);
  });

  it('refuses registration for anyone not listed in ADMIN_EMAILS', async () => {
    const stranger = await call(register, creds('stranger@example.com'));
    expect(stranger.status).toBe(403);
    expect(stranger.session).toBeNull();
    process.env.ADMIN_EMAILS = 'boss@omniads.io';
    expect((await call(register, creds('stranger@example.com'))).status).toBe(403);
    expect(await (await getDb()).select().from(users)).toHaveLength(0);
  });

  it('logs in with the right password only, with one generic error', async () => {
    await signUp('carol@omniads.io');
    const ok = await call(login, creds('CAROL@omniads.io'));
    expect(ok.status).toBe(200);
    expect(ok.session).toBeTruthy();

    const wrong = await call(login, creds('carol@omniads.io', 'wrong-password'));
    const unknown = await call(login, creds('nobody@omniads.io'));
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.session).toBeNull();
  });

  it('throttles repeated failures per email', async () => {
    await call(register, creds('dave@omniads.io'));
    for (let i = 0; i < 8; i++) await call(login, creds('dave@omniads.io', 'bad-password'));
    const blocked = await call(login, creds('dave@omniads.io'));
    expect(blocked.status).toBe(429);
  });

  it('serves the profile from the cookie and clears it on logout', async () => {
    const { token, id } = await signUp('erin@omniads.io');
    expect((await call(me, { token })).body).toMatchObject({ userId: id, email: 'erin@omniads.io', role: 'USER' });
    expect((await call(me)).status).toBe(401);
    expect((await call(me, { token: 'garbage' })).status).toBe(401);

    const out = await call(logout, { method: 'POST', token });
    expect(out.status).toBe(200);
    expect(out.setCookie).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });

  it('only gives ADMIN to emails listed in ADMIN_EMAILS', async () => {
    const plain = await signUp('plain@omniads.io');
    expect((await call(me, { token: plain.token })).body.role).toBe('USER');
    const boss = await signUp('boss@omniads.io', 'ADMIN');
    expect((await call(me, { token: boss.token })).body.role).toBe('ADMIN');
    // Registering cannot be talked into an account through the payload.
    const sneaky = await call(register, { method: 'POST', body: { email: 'sneaky@omniads.io', password: 'password123', role: 'ADMIN' } });
    expect(sneaky.status).toBe(403);
  });

  it('rejects expired, foreign-signed and orphaned tokens', async () => {
    const { token, id } = await signUp('frank@omniads.io');
    const secret = new TextEncoder().encode('another-secret');
    const forged = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(id).setExpirationTime('1h').sign(secret);
    expect((await call(me, { token: forged })).status).toBe(401);

    const secretKey = new TextEncoder().encode('test-secret');
    const expired = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(id).setIssuedAt(1).setExpirationTime(2).sign(secretKey);
    expect((await call(me, { token: expired })).status).toBe(401);

    const ghost = await createSessionToken({ userId: '00000000-0000-0000-0000-000000000000', email: 'g@x.io', role: 'ADMIN' });
    expect((await call(me, { token: ghost })).status).toBe(401);
    expect((await call(me, { token })).status).toBe(200);
  });

  it('blocks cross-origin writes that carry the session cookie', async () => {
    const { token } = await signUp('gina@omniads.io');
    const evil = await call(logout, { method: 'POST', token, headers: { origin: 'https://evil.example', host: 'app.omniads.io' } });
    expect(evil.status).toBe(403);
    const same = await call(logout, { method: 'POST', token, headers: { origin: 'https://app.omniads.io', host: 'app.omniads.io' } });
    expect(same.status).toBe(200);
  });
});

describe('sync + dashboard', () => {
  it('blocks non-admins and seeds data for admins', async () => {
    const user = await signUp('user@omniads.io');
    const admin = await signUp('admin@omniads.io', 'ADMIN');

    expect((await call(sync, { method: 'POST', token: user.token })).status).toBe(403);

    const synced = await call(sync, { method: 'POST', token: admin.token });
    expect(synced.status).toBe(200);
    expect(synced.body.success).toBe(true);
    expect(synced.body.stats.campaigns).toBeGreaterThanOrEqual(3);

    // Re-syncing does not duplicate seed data.
    const again = await call(sync, { method: 'POST', token: admin.token });
    expect(again.body.stats).toMatchObject({ campaigns: 3, products: 2, recommendationsCreated: 0 });

    const k = await call(kpis, { token: user.token, query: 'period=7d' });
    expect(k.body.totalCampaigns).toBe(3);
    expect(k.body.totalInvestment).toBe(2900);
    expect(k.body.avgRoas).toBe(3.04);

    const t = await call(trends, { token: user.token, query: 'period=7d' });
    expect(t.body.meta).toHaveLength(7);
    expect(Object.keys(t.body).sort()).toEqual(['google', 'meta', 'tiktok']);

    const s = await call(summary, { token: user.token });
    expect(s.body).toHaveLength(3);

    const all = await call(allCampaigns, { token: user.token, query: 'period=7d' });
    expect(all.status).toBe(200);
    expect(all.body).toHaveLength(3);
    expect(all.body[0]).toMatchObject({ name: expect.any(String), status: 'active', platform: expect.any(String) });
    expect(all.body.map((c: { roas: number }) => c.roas).sort((a: number, b: number) => b - a)).toEqual([4, 3.5, 1.1]);

    const tp = await call(top, { token: user.token, query: 'limit=2' });
    expect(tp.body.map((c: { roas: number }) => c.roas)).toEqual([4, 3.5]);
    const bt = await call(bottom, { token: user.token, query: 'limit=1' });
    expect(bt.body[0].roas).toBe(1.1);
    expect((await call(top, { token: user.token, query: 'limit=0' })).status).toBe(422);

    expect((await call(insight, { token: user.token })).body.insight).toContain('TikTok');
    expect((await call(kpis)).status).toBe(401);
  });
});

describe('recommendations workflow + opportunities', () => {
  it('runs the full recommendation lifecycle', async () => {
    const admin = await signUp('lead@omniads.io', 'ADMIN');
    await call(sync, { method: 'POST', token: admin.token });

    const items = await call(actionItems, { token: admin.token });
    expect(items.body.length).toBeGreaterThanOrEqual(1);
    const recId = items.body[0].id as string;
    const p = { id: recId };

    const assigned = await call(assign, { method: 'POST', token: admin.token, params: p, body: { ownerId: admin.id, dueDate: '2030-01-31' } });
    expect(assigned.body).toMatchObject({ status: 'IN_PROGRESS', ownerId: admin.id, dueDate: '2030-01-31' });

    const prio = await call(setPriority, { method: 'PUT', token: admin.token, params: p, body: { priority: 'P1' } });
    expect(prio.body.priority).toBe('P1');
    expect((await call(setPriority, { method: 'PUT', token: admin.token, params: p, body: { priority: 'P9' } })).status).toBe(422);

    const st = await call(setStatus, { method: 'PUT', token: admin.token, params: p, body: { status: 'DONE', userId: admin.id, notes: 'shipped' } });
    expect(st.body.status).toBe('DONE');

    const acts = await call(activities, { token: admin.token, params: p });
    expect(acts.body).toHaveLength(2);
    expect(acts.body[0]).toMatchObject({ fromStatus: 'IN_PROGRESS', toStatus: 'DONE', notes: 'shipped' });

    expect((await call(archive, { method: 'POST', token: admin.token, params: p })).status).toBe(200);
    expect((await call(actionItems, { token: admin.token })).body.find((r: { id: string }) => r.id === recId)).toBeUndefined();

    const missing = { id: '00000000-0000-0000-0000-000000000000' };
    expect((await call(archive, { method: 'POST', token: admin.token, params: missing })).status).toBe(404);
    expect((await call(assign, { method: 'POST', token: admin.token, params: missing, body: { ownerId: admin.id } })).status).toBe(404);
    expect((await call(setStatus, { method: 'PUT', token: admin.token, params: missing, body: { status: 'DONE', userId: admin.id } })).status).toBe(404);
    expect((await call(setPriority, { method: 'PUT', token: admin.token, params: missing, body: { priority: 'P2' } })).status).toBe(404);
  });

  it('manages tasks, analytics and opportunities', async () => {
    const admin = await signUp('lead2@omniads.io', 'ADMIN');
    await call(sync, { method: 'POST', token: admin.token });
    const db = await getDb();
    const [task] = await db.insert(tasks).values({ type: 'QA_CHECK', title: 'Verify ROAS lift' }).returning();

    const list = await call(listTasks, { token: admin.token });
    expect(list.body).toHaveLength(1);
    expect((await call(listTasks, { token: admin.token, query: 'status=DONE' })).body).toHaveLength(0);
    expect((await call(listTasks, { token: admin.token, query: 'status=BOGUS' })).status).toBe(422);

    const done = await call(updateTask, { method: 'PUT', token: admin.token, params: { id: task.id }, body: { status: 'DONE', title: 'Verified' } });
    expect(done.body).toMatchObject({ status: 'DONE', title: 'Verified' });
    expect(done.body.completedAt).toBeTruthy();
    expect((await call(updateTask, { method: 'PUT', token: admin.token, params: { id: task.id }, body: {} })).status).toBe(200);
    expect((await call(updateTask, { method: 'PUT', token: admin.token, params: { id: 'nope' }, body: {} })).status).toBe(404);

    const a = await call(analytics, { token: admin.token });
    expect(a.body.totalTasks).toBe(1);
    expect(a.body.tasksByStatus.DONE).toBe(1);
    expect(a.body.recommendationsByStatus.NEW).toBeGreaterThanOrEqual(1);

    const org = await call(organic, { token: admin.token });
    expect(org.body).toHaveLength(2);
    expect(org.body[0]).toMatchObject({ name: 'Wireless Noise-Canceling Headphones', estimatedRoas: 4.42 });
    const bun = await call(bundles, { token: admin.token });
    expect(bun.body[0].suggestedBundlePrice).toBe(179.98);
  });

  it('falls back to a sample bundle when there are too few products', async () => {
    const admin = await signUp('lead3@omniads.io', 'ADMIN');
    const bun = await call(bundles, { token: admin.token });
    expect(bun.body[0].product1).toBe('Wireless Noise-Canceling Headphones');
  });
});

describe('ai analyses', () => {
  it('lists, searches and collects feedback scoped to the workspace', async () => {
    const { token, id } = await signUp('analyst@omniads.io');
    const other = await signUp('other@omniads.io');
    const db = await getDb();
    const [analysis] = await db
      .insert(aiAnalyses)
      .values({
        workspaceId: id,
        analysisType: 'INSIGHT',
        provider: 'ANTHROPIC',
        model: 'claude-3-5-sonnet-20241022',
        prompt: 'Analyze Q4 ROAS',
        response: '100%_ Scale Meta lookalike campaigns.',
        inputSnapshot: { campaigns: 3 },
        latencyMs: 120,
      })
      .returning();
    const p = { id: analysis.id };

    expect((await call(listAnalyses, { token })).body).toHaveLength(1);
    expect((await call(listAnalyses, { token: other.token })).body).toHaveLength(0);
    expect((await call(getAnalysis, { token, params: p })).body.id).toBe(analysis.id);
    expect((await call(getAnalysis, { token: other.token, params: p })).status).toBe(404);

    const found = await call(searchAnalyses, { method: 'POST', token, body: { query: 'meta', analysisType: 'INSIGHT' } });
    expect(found.body).toHaveLength(1);
    // LIKE wildcards in user input are escaped, not interpreted.
    expect((await call(searchAnalyses, { method: 'POST', token, body: { query: '100%_' } })).body).toHaveLength(1);
    expect((await call(searchAnalyses, { method: 'POST', token, body: { query: '%zzz' } })).body).toHaveLength(0);
    const dated = await call(searchAnalyses, { method: 'POST', token, body: { startDate: '2000-01-01T00:00:00Z', endDate: '2001-01-01T00:00:00Z' } });
    expect(dated.body).toHaveLength(0);

    const fb = await call(feedback, { method: 'POST', token, params: p, body: { rating: 5, helpful: true, comment: 'Accurate' } });
    expect(fb.body).toMatchObject({ rating: 5, helpful: true, userId: id });
    expect((await call(feedback, { method: 'POST', token: other.token, params: p, body: { rating: 1 } })).status).toBe(404);

    expect((await call(outcome, { token, params: p })).body).toEqual([]);
    expect((await call(outcome, { token: other.token, params: p })).status).toBe(404);
  });
});

describe('generic feature CRUD', () => {
  it.each(['budget-scenarios', 'ai-agents', 'budget-rebalancer'])('supports full CRUD for %s', async (feature) => {
    const { token } = await signUp(`crud-${feature}@omniads.io`);
    const created = await call(featureCreate, { method: 'POST', token, params: { feature }, body: { name: 'Test Item', config: { threshold: 2.5 } } });
    expect(created.status).toBe(201);
    const id = created.body.id as string;
    const p = { feature, id };

    expect((await call(featureList, { token, params: { feature } })).body.some((i: { id: string }) => i.id === id)).toBe(true);
    expect((await call(featureGet, { token, params: p })).body.name).toBe('Test Item');
    expect((await call(featurePatch, { method: 'PATCH', token, params: p, body: { name: 'Updated Item' } })).body.name).toBe('Updated Item');
    const put = await call(featurePut, { method: 'PUT', token, params: p, body: { isActive: false, results: { ok: true } } });
    expect(put.body).toMatchObject({ isActive: false, results: { ok: true }, name: 'Updated Item' });
    expect((await call(featureDelete, { method: 'DELETE', token, params: p })).body).toEqual({ success: true, deletedId: id });
    expect((await call(featureGet, { token, params: p })).status).toBe(404);
    expect((await call(featureDelete, { method: 'DELETE', token, params: p })).status).toBe(404);
  });

  it('is scoped per slug, rejects unknown slugs and requires auth', async () => {
    const { token } = await signUp('scope@omniads.io');
    const created = await call(featureCreate, { method: 'POST', token, params: { feature: 'ai-agents' }, body: {} });
    expect(created.body.name).toBe('Untitled');
    expect((await call(featureGet, { token, params: { feature: 'budget-scenarios', id: created.body.id } })).status).toBe(404);
    expect((await call(featureList, { token, params: { feature: 'not-a-feature' } })).status).toBe(404);
    expect((await call(featureCreate, { method: 'POST', token, params: { feature: 'not-a-feature' }, body: {} })).status).toBe(404);
    expect((await call(featurePatch, { method: 'PATCH', token, params: { feature: 'ai-agents', id: 'missing' }, body: { name: 'x' } })).status).toBe(404);
    expect((await call(featureList, { params: { feature: 'ai-agents' } })).status).toBe(401);
  });
});
