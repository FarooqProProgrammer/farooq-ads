import { inArray } from 'drizzle-orm';
import { decrypt, encrypt } from '@/server/crypto';
import { getSettings, type Settings } from '@/server/config';
import type { Db } from '@/server/db';
import { appSettings } from '@/server/db/schema';
import { findSettingDef, SETTING_DEFS, type SettingDef } from '@/server/settings-registry';

export interface SettingView extends SettingDef {
  configured: boolean;
  source: 'ui' | 'env' | 'unset';
  /** Plain value for non-secrets, `••••abcd` hint for secrets, null when unset. */
  display: string | null;
}

async function loadStored(db: Db): Promise<Map<string, string>> {
  const rows = await db.select().from(appSettings);
  const out = new Map<string, string>();
  for (const r of rows) {
    const value = decrypt(r.valueEncrypted);
    if (value) out.set(r.key, value);
  }
  return out;
}

const mask = (v: string) => `••••${v.slice(-4)}`;

export async function listSettings(db: Db): Promise<SettingView[]> {
  const stored = await loadStored(db);
  return SETTING_DEFS.map((def) => {
    const fromUi = stored.get(def.key);
    const fromEnv = process.env[def.key];
    const value = fromUi ?? (fromEnv || undefined);
    return {
      ...def,
      configured: !!value,
      source: fromUi ? 'ui' : fromEnv ? 'env' : 'unset',
      display: !value ? null : def.secret ? mask(value) : value,
    };
  });
}

/** Sets (non-empty string) or clears (null / empty) each key. Unknown keys are rejected by the caller. */
export async function saveSettings(db: Db, values: Record<string, string | null>, userId: string) {
  const toClear: string[] = [];
  for (const [key, raw] of Object.entries(values)) {
    const value = raw?.trim();
    if (!value) {
      toClear.push(key);
      continue;
    }
    const valueEncrypted = encrypt(value);
    await db
      .insert(appSettings)
      .values({ key, valueEncrypted, updatedBy: userId })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { valueEncrypted, updatedBy: userId, updatedAt: new Date() },
      });
  }
  if (toClear.length) await db.delete(appSettings).where(inArray(appSettings.key, toClear));
}

export const isKnownKey = (key: string) => !!findSettingDef(key);

/** Reads any Settings-page key: the value saved in the UI, else the environment variable. */
export async function getSettingReader(db: Db): Promise<(key: string) => string | null> {
  const stored = await loadStored(db);
  return (key) => stored.get(key) ?? (process.env[key] || null);
}

/** Environment settings overlaid with values saved from the UI (UI wins). */
export async function getEffectiveSettings(db?: Db): Promise<Settings> {
  const base = getSettings();
  if (!db) return base;
  const stored = await loadStored(db);
  if (stored.size === 0) return base;
  const merged = { ...process.env } as Record<string, string | undefined>;
  for (const [k, v] of stored) merged[k] = v;
  return getSettings(merged);
}
