import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SETTING_KEYS } from '@/server/settings-registry';

describe('third-party keys', () => {
  it.each(['.env.example', 'docker-compose.yml'])('%s lists every key the Settings page accepts', (file) => {
    const text = readFileSync(file, 'utf8');
    const missing = SETTING_KEYS.filter((key) => !new RegExp(`^\\s*${key}[=:]`, 'm').test(text));
    expect(missing).toEqual([]);
  });
});
