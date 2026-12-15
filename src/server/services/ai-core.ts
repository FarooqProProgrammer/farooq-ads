import { createHash } from 'node:crypto';
import { getSettings } from '@/server/config';
import { getEffectiveSettings } from '@/server/services/app-settings';
import type { Db } from '@/server/db';
import { aiRequestLogs, type RecommendationType } from '@/server/db/schema';

export interface CampaignInput {
  id?: string;
  name?: string;
  platform?: string;
  roas?: number;
}

export interface ProductInput {
  id?: string;
  name?: string;
  price?: number;
  conversionRate?: number;
}

export interface GeneratedRecommendation {
  type: RecommendationType;
  title: string;
  description: string;
  data?: Record<string, unknown>;
  priority?: number;
}

type CacheEntry = { expiresAt: number; value: GeneratedRecommendation[] };

/** Anthropic Claude / OpenAI integration with caching, rate limiting and a mock fallback. */
export class AICoreClient {
  private cache = new Map<string, CacheEntry>();
  private rateLimits = new Map<string, { count: number; resetAt: number }>();

  private checkRateLimit(workspaceId?: string | null) {
    if (!workspaceId) return;
    const now = Date.now();
    const record = this.rateLimits.get(workspaceId);
    if (!record || now > record.resetAt) {
      this.rateLimits.set(workspaceId, { count: 1, resetAt: now + 3_600_000 });
      return;
    }
    if (record.count >= getSettings().AI_MAX_REQUESTS_PER_HOUR) {
      throw new Error('AI rate limit exceeded for workspace');
    }
    record.count += 1;
  }

  private cacheKey(payload: unknown) {
    return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  private getCached(key: string) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.value;
  }

  private setCached(key: string, value: GeneratedRecommendation[]) {
    const ttl = Math.max(1, getSettings().AI_CACHE_TTL_SECONDS);
    this.cache.set(key, { expiresAt: Date.now() + ttl * 1000, value });
  }

  clearCache() {
    this.cache.clear();
    this.rateLimits.clear();
  }

  mockRecommendations(campaigns: CampaignInput[]): GeneratedRecommendation[] {
    const recs: GeneratedRecommendation[] = [];
    for (const camp of campaigns.slice(0, 3)) {
      const roas = Number(camp.roas ?? 0);
      const name = camp.name ?? 'Campaign';
      if (roas < 1.5) {
        recs.push({
          type: 'PAUSE_CAMPAIGN',
          title: `Pause low-ROAS campaign: ${name}`,
          description: `Current ROAS is ${roas.toFixed(2)}x, below target threshold.`,
          data: { campaignId: camp.id, currentRoas: roas },
          priority: 1,
        });
      } else if (roas >= 3.0) {
        recs.push({
          type: 'SCALE_CAMPAIGN',
          title: `Scale high-ROAS campaign: ${name}`,
          description: `Strong ROAS of ${roas.toFixed(2)}x; consider +20% daily budget.`,
          data: { campaignId: camp.id, currentRoas: roas },
          priority: 2,
        });
      }
    }
    if (recs.length === 0) {
      recs.push({
        type: 'BUDGET_SHIFT',
        title: 'Reallocate budget to top-performing channels',
        description: 'Shift 15% spend from underperforming ad sets to highest ROAS campaigns.',
        data: { suggestedShiftPercent: 15 },
        priority: 2,
      });
    }
    return recs;
  }

  private async log(
    db: Db | undefined,
    entry: { workspaceId?: string | null; provider: string; model: string; tokensUsed: number; started: number; error?: string },
  ) {
    if (!db) return;
    await db.insert(aiRequestLogs).values({
      workspaceId: entry.workspaceId ?? null,
      provider: entry.provider,
      model: entry.model,
      tokensUsed: entry.tokensUsed,
      latencyMs: Math.round(performance.now() - entry.started),
      status: entry.error ? 'FAILED' : 'SUCCESS',
      errorMessage: entry.error ?? null,
    });
  }

  private async callProvider(provider: string, apiKey: string, model: string, prompt: string) {
    const { AI_REQUEST_TIMEOUT_MS, AI_MAX_RETRIES } = getSettings();
    if (provider === 'anthropic') {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      const client = new Anthropic({ apiKey, timeout: AI_REQUEST_TIMEOUT_MS, maxRetries: AI_MAX_RETRIES });
      const resp = await client.messages.create({
        model,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      });
      const block = resp.content.find((b) => b.type === 'text');
      return {
        text: block && block.type === 'text' ? block.text : '[]',
        tokens: (resp.usage?.input_tokens ?? 0) + (resp.usage?.output_tokens ?? 0),
      };
    }
    const { default: OpenAI } = await import('openai');
    const client = new OpenAI({ apiKey, timeout: AI_REQUEST_TIMEOUT_MS, maxRetries: AI_MAX_RETRIES });
    const resp = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
    });
    return { text: resp.choices[0]?.message?.content ?? '[]', tokens: resp.usage?.total_tokens ?? 0 };
  }

  async generateRecommendations(
    campaigns: CampaignInput[],
    products: ProductInput[],
    sales: unknown[],
    opts: { workspaceId?: string | null; db?: Db } = {},
  ): Promise<GeneratedRecommendation[]> {
    const { workspaceId, db } = opts;
    const settings = await getEffectiveSettings(db);
    this.checkRateLimit(workspaceId);

    const key = this.cacheKey({ campaigns, products, sales });
    const cached = this.getCached(key);
    if (cached) return cached;

    const started = performance.now();
    const provider = settings.AI_PROVIDER.toLowerCase();
    const model = provider === 'anthropic' ? settings.ANTHROPIC_MODEL : settings.OPENAI_MODEL;
    const apiKey = provider === 'anthropic' ? settings.ANTHROPIC_API_KEY : settings.OPENAI_API_KEY;

    // Fall back cleanly to mock mode if enabled or if the API key is missing / a placeholder.
    if (settings.AI_MOCK_MODE || !apiKey || apiKey.includes('your-key-here')) {
      const result = this.mockRecommendations(campaigns);
      this.setCached(key, result);
      await this.log(db, { workspaceId, provider: 'MOCK', model: 'mock-v1', tokensUsed: 0, started });
      return result;
    }

    const prompt =
      'Analyze these advertising campaigns, products, and sales metrics, and return a JSON ' +
      'array of recommendations with keys: type, title, description, data, priority.\n' +
      `Campaigns: ${JSON.stringify(campaigns.slice(0, 10))}\n` +
      `Products: ${JSON.stringify(products.slice(0, 10))}`;

    try {
      const { text, tokens } = await this.callProvider(provider, apiKey, model, prompt);
      let parsed: unknown = JSON.parse(text);
      if (!Array.isArray(parsed)) parsed = this.mockRecommendations(campaigns);
      const result = parsed as GeneratedRecommendation[];
      this.setCached(key, result);
      await this.log(db, { workspaceId, provider: provider.toUpperCase(), model, tokensUsed: tokens, started });
      return result;
    } catch (err) {
      await this.log(db, {
        workspaceId,
        provider: provider.toUpperCase(),
        model,
        tokensUsed: 0,
        started,
        error: err instanceof Error ? err.message : String(err),
      });
      const fallback = this.mockRecommendations(campaigns);
      this.setCached(key, fallback);
      return fallback;
    }
  }
}

export const aiCoreClient = new AICoreClient();
