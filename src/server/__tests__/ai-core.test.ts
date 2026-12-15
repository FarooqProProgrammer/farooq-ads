import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { resetDb } from '@/test/api-helpers';
import { getDb } from '@/server/db';
import { aiRequestLogs } from '@/server/db/schema';
import { AICoreClient } from '@/server/services/ai-core';

const anthropicCreate = vi.fn();
const openaiCreate = vi.fn();

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { create: anthropicCreate };
  },
}));
vi.mock('openai', () => ({
  default: class {
    chat = { completions: { create: openaiCreate } };
  },
}));

const campaigns = [
  { id: 'c1', name: 'Low', roas: 1.0 },
  { id: 'c2', name: 'High', roas: 3.5 },
  { id: 'c3', name: 'Mid', roas: 2.0 },
];
const recJson = [{ type: 'BUDGET_SHIFT', title: 'Shift', description: 'd', data: {} }];

function useEnv(env: Record<string, string>) {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
}

beforeEach(async () => {
  vi.unstubAllEnvs();
  anthropicCreate.mockReset();
  openaiCreate.mockReset();
  await resetDb();
});

describe('mockRecommendations', () => {
  const client = new AICoreClient();

  it('pauses low ROAS and scales high ROAS campaigns', () => {
    const recs = client.mockRecommendations(campaigns);
    expect(recs.map((r) => r.type)).toEqual(['PAUSE_CAMPAIGN', 'SCALE_CAMPAIGN']);
    expect(recs[0].title).toContain('Low');
    expect(recs[1].description).toContain('3.50x');
  });

  it('falls back to a budget shift when nothing stands out', () => {
    expect(client.mockRecommendations([{ roas: 2 }])[0].type).toBe('BUDGET_SHIFT');
    expect(client.mockRecommendations([{ name: undefined }])[0].type).toBe('PAUSE_CAMPAIGN');
  });
});

describe('generateRecommendations', () => {
  it('uses mock mode, caches the result and logs the request', async () => {
    const db = await getDb();
    const client = new AICoreClient();
    const first = await client.generateRecommendations(campaigns, [], [], { db });
    const second = await client.generateRecommendations(campaigns, [], [], { db });
    expect(second).toBe(first);
    const logs = await db.select().from(aiRequestLogs).where(eq(aiRequestLogs.provider, 'MOCK'));
    expect(logs).toHaveLength(1); // second call served from cache
    client.clearCache();
    await client.generateRecommendations(campaigns, [], []); // no db -> no logging, no crash
  });

  it('enforces the per-workspace hourly rate limit', async () => {
    useEnv({ AI_MAX_REQUESTS_PER_HOUR: '2' });
    const client = new AICoreClient();
    const call = (n: number) => client.generateRecommendations([{ roas: n }], [], [], { workspaceId: 'ws' });
    await call(1);
    await call(2);
    await expect(call(3)).rejects.toThrow('rate limit');
    await expect(client.generateRecommendations([{ roas: 9 }], [], [], { workspaceId: 'other' })).resolves.toBeDefined();
  });

  it('expires cached entries after the TTL', async () => {
    useEnv({ AI_CACHE_TTL_SECONDS: '1' });
    vi.useFakeTimers();
    try {
      const client = new AICoreClient();
      const a = await client.generateRecommendations(campaigns, [], []);
      vi.advanceTimersByTime(2000);
      const b = await client.generateRecommendations(campaigns, [], []);
      expect(b).not.toBe(a);
      expect(b).toEqual(a);
    } finally {
      vi.useRealTimers();
    }
  });

  it('calls Anthropic when a real key is configured', async () => {
    useEnv({ AI_MOCK_MODE: 'false', AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-ant-real' });
    anthropicCreate.mockResolvedValue({
      content: [{ type: 'text', text: JSON.stringify(recJson) }],
      usage: { input_tokens: 10, output_tokens: 5 },
    });
    const db = await getDb();
    const recs = await new AICoreClient().generateRecommendations(campaigns, [], [], { db, workspaceId: 'w' });
    expect(recs).toEqual(recJson);
    const [log] = await db.select().from(aiRequestLogs);
    expect(log).toMatchObject({ provider: 'ANTHROPIC', tokensUsed: 15, status: 'SUCCESS', workspaceId: 'w' });
  });

  it('calls OpenAI when configured', async () => {
    useEnv({ AI_MOCK_MODE: 'false', AI_PROVIDER: 'openai', OPENAI_API_KEY: 'sk-real' });
    openaiCreate.mockResolvedValue({ choices: [{ message: { content: JSON.stringify(recJson) } }], usage: { total_tokens: 42 } });
    const db = await getDb();
    const recs = await new AICoreClient().generateRecommendations(campaigns, [], [], { db });
    expect(recs).toEqual(recJson);
    expect((await db.select().from(aiRequestLogs))[0]).toMatchObject({ provider: 'OPENAI', tokensUsed: 42 });
  });

  it('handles empty provider payloads and non-array JSON', async () => {
    useEnv({ AI_MOCK_MODE: 'false', AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-ant-real' });
    anthropicCreate.mockResolvedValue({ content: [], usage: undefined });
    const empty = await new AICoreClient().generateRecommendations(campaigns, [], []);
    expect(empty).toEqual([]);

    anthropicCreate.mockResolvedValue({ content: [{ type: 'text', text: '{"not":"an array"}' }], usage: { input_tokens: 1, output_tokens: 1 } });
    const mocked = await new AICoreClient().generateRecommendations([{ roas: 0.5 }], [], []);
    expect(mocked[0].type).toBe('PAUSE_CAMPAIGN');

    useEnv({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'sk-real' });
    openaiCreate.mockResolvedValue({ choices: [], usage: undefined });
    expect(await new AICoreClient().generateRecommendations(campaigns, [], [])).toEqual([]);
  });

  it('falls back to mock recommendations and logs a failure when the provider errors', async () => {
    useEnv({ AI_MOCK_MODE: 'false', AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-ant-real' });
    anthropicCreate.mockRejectedValue(new Error('boom'));
    const db = await getDb();
    const recs = await new AICoreClient().generateRecommendations(campaigns, [], [], { db });
    expect(recs[0].type).toBe('PAUSE_CAMPAIGN');
    expect((await db.select().from(aiRequestLogs))[0]).toMatchObject({ status: 'FAILED', errorMessage: 'boom' });

    anthropicCreate.mockRejectedValue('string failure');
    await new AICoreClient().generateRecommendations([{ roas: 2 }], [], [], { db });
    expect((await db.select().from(aiRequestLogs)).some((l) => l.errorMessage === 'string failure')).toBe(true);
  });

  it('treats placeholder keys as missing', async () => {
    useEnv({ AI_MOCK_MODE: 'false', ANTHROPIC_API_KEY: 'sk-ant-your-key-here' });
    await new AICoreClient().generateRecommendations(campaigns, [], []);
    expect(anthropicCreate).not.toHaveBeenCalled();
  });
});
