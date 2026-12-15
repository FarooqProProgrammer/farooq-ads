import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call, resetDb } from '@/test/api-helpers';
import { getDb } from '@/server/db';
import { appSettings } from '@/server/db/schema';
import { decrypt, encrypt } from '@/server/crypto';
import { getEffectiveSettings } from '@/server/services/app-settings';
import { AICoreClient } from '@/server/services/ai-core';
import { POST as register } from '@/app/api/v1/auth/register/route';
import { GET as getSettings, PUT as putSettings } from '@/app/api/v1/settings/route';

const anthropicCreate = vi.fn();
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { create: anthropicCreate };
  },
}));

async function signUp(email: string, role: 'USER' | 'ADMIN') {
  const res = await call(register, { method: 'POST', body: { email, password: 'password123', role } });
  return res.body.access_token as string;
}

beforeEach(async () => {
  vi.unstubAllEnvs();
  anthropicCreate.mockReset();
  await resetDb();
});

describe('crypto', () => {
  it('round-trips and rejects tampered or foreign payloads', () => {
    const enc = encrypt('sk-secret');
    expect(enc).not.toContain('sk-secret');
    expect(decrypt(enc)).toBe('sk-secret');
    expect(decrypt(enc.slice(0, -2) + 'AA')).toBeNull();
    expect(decrypt('garbage')).toBeNull();
    vi.stubEnv('SETTINGS_ENCRYPTION_KEY', 'another-key');
    expect(decrypt(enc)).toBeNull();
  });
});

describe('/api/v1/settings', () => {
  it('requires auth and the admin role', async () => {
    expect((await call(getSettings)).status).toBe(401);
    const user = await signUp('u@x.io', 'USER');
    expect((await call(getSettings, { token: user })).status).toBe(403);
    expect((await call(putSettings, { method: 'PUT', token: user, body: { values: {} } })).status).toBe(403);
  });

  it('saves values encrypted, masks secrets and reports the source', async () => {
    const token = await signUp('a@x.io', 'ADMIN');
    vi.stubEnv('OPENAI_MODEL', 'gpt-from-env');

    const put = await call(putSettings, {
      method: 'PUT',
      token,
      body: { values: { ANTHROPIC_API_KEY: 'sk-ant-abcd1234', META_ADS_ACCOUNT_ID: 'act_99' } },
    });
    expect(put.status).toBe(200);
    expect(JSON.stringify(put.body)).not.toContain('sk-ant-abcd1234');

    const byKey = Object.fromEntries(put.body.settings.map((s: { key: string }) => [s.key, s]));
    expect(byKey.ANTHROPIC_API_KEY).toMatchObject({ configured: true, source: 'ui', display: '••••1234' });
    expect(byKey.META_ADS_ACCOUNT_ID).toMatchObject({ source: 'ui', display: 'act_99' });
    expect(byKey.OPENAI_MODEL).toMatchObject({ source: 'env', display: 'gpt-from-env' });
    expect(byKey.OPENAI_API_KEY).toMatchObject({ configured: false, source: 'unset', display: null });

    const db = await getDb();
    const rows = await db.select().from(appSettings);
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => !r.valueEncrypted.includes('sk-ant'))).toBe(true);

    // upsert + clear
    const second = await call(putSettings, {
      method: 'PUT',
      token,
      body: { values: { ANTHROPIC_API_KEY: 'sk-ant-zzzz9999', META_ADS_ACCOUNT_ID: null } },
    });
    const again = Object.fromEntries(second.body.settings.map((s: { key: string }) => [s.key, s]));
    expect(again.ANTHROPIC_API_KEY.display).toBe('••••9999');
    expect(again.META_ADS_ACCOUNT_ID.configured).toBe(false);
    expect((await db.select().from(appSettings)).length).toBe(1);

    const list = await call(getSettings, { token });
    expect(list.status).toBe(200);
    expect(Object.keys(list.body.groups)).toContain('google');
  });

  it('rejects unknown keys and malformed bodies', async () => {
    const token = await signUp('a@x.io', 'ADMIN');
    const bad = await call(putSettings, { method: 'PUT', token, body: { values: { DATABASE_URL: 'x' } } });
    expect(bad.status).toBe(422);
    expect((await call(putSettings, { method: 'PUT', token, body: { nope: 1 } })).status).toBe(422);
  });

  it('ignores stored values that cannot be decrypted', async () => {
    const db = await getDb();
    await db.insert(appSettings).values({ key: 'ANTHROPIC_API_KEY', valueEncrypted: 'broken' });
    const token = await signUp('a@x.io', 'ADMIN');
    const res = await call(getSettings, { token });
    const s = res.body.settings.find((x: { key: string }) => x.key === 'ANTHROPIC_API_KEY');
    expect(s.configured).toBe(false);
  });
});

describe('effective settings', () => {
  it('overlays UI values on the environment and feeds the AI client', async () => {
    const db = await getDb();
    expect((await getEffectiveSettings()).ANTHROPIC_API_KEY).toBe('');
    expect((await getEffectiveSettings(db)).ANTHROPIC_API_KEY).toBe('');

    const token = await signUp('a@x.io', 'ADMIN');
    await call(putSettings, {
      method: 'PUT',
      token,
      body: { values: { ANTHROPIC_API_KEY: 'sk-ui-key', AI_PROVIDER: 'anthropic', AI_MOCK_MODE: 'false' } },
    });
    expect((await getEffectiveSettings(db)).ANTHROPIC_API_KEY).toBe('sk-ui-key');

    anthropicCreate.mockResolvedValue({
      content: [{ type: 'text', text: '[{"type":"BUDGET_SHIFT","title":"T","description":"d"}]' }],
      usage: { input_tokens: 1, output_tokens: 2 },
    });
    const client = new AICoreClient();
    const recs = await client.generateRecommendations([{ name: 'c', roas: 2 }], [], [], { db });
    expect(anthropicCreate).toHaveBeenCalledTimes(1);
    expect(recs[0].title).toBe('T');
  });
});
