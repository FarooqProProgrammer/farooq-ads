import { describe, expect, it } from 'vitest';
import { formatDate, formatLabel, platformName } from '@/lib/utils';

describe('display formatting', () => {
  it('turns stored enum values into readable labels', () => {
    expect(formatLabel('PENDING')).toBe('Pending');
    expect(formatLabel('IN_PROGRESS')).toBe('In progress');
    expect(formatLabel('active')).toBe('Active');
  });

  it('names known platforms and labels unknown ones', () => {
    expect(platformName('tiktok')).toBe('TikTok');
    expect(platformName('meta')).toBe('Meta');
    expect(platformName('LINKEDIN')).toBe('Linkedin');
  });

  it('writes dates in English without shifting date-only values', () => {
    expect(formatDate('2026-12-01')).toBe('Dec 1, 2026');
    expect(formatDate('2026-12-01', { month: 'short', day: 'numeric' })).toBe('Dec 1');
  });
});
