'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import apiClient, { ApiError } from '@/lib/api-client';

interface SettingView {
  key: string;
  label: string;
  group: string;
  secret: boolean;
  options?: string[];
  configured: boolean;
  source: 'ui' | 'env' | 'unset';
  display: string | null;
}

interface SettingsResponse {
  groups: Record<string, { title: string; description: string }>;
  settings: SettingView[];
}

export default function SettingsPage() {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.get<SettingsResponse>('/api/v1/settings');
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load settings');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = Object.keys(draft).length + cleared.size > 0;

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    const values: Record<string, string | null> = { ...draft };
    for (const key of cleared) values[key] = null;
    try {
      const res = await apiClient.put<SettingsResponse>('/api/v1/settings', { values });
      setData(res);
      setDraft({});
      setCleared(new Set());
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <PageLoading />;

  if (!data) {
    return (
      <div className="space-y-2">
        <h1 className="display text-2xl font-semibold">Settings</h1>
        <Alert variant="destructive">
          <AlertDescription>{error ?? 'Settings unavailable'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const groups = Object.entries(data.groups);

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Settings"
        description="Connect your AI provider and ad accounts. Values are stored encrypted and override environment variables. Secrets are never shown again after saving."
        actions={
          <Button onClick={save} disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save settings'}
          </Button>
        }
      />

      {groups.map(([group, meta]) => (
        <Card key={group} className="rise space-y-5 p-6">
          <div>
            <h2 className="display text-lg font-medium">{meta.title}</h2>
            <p className="text-sm text-muted-foreground">{meta.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {data.settings
              .filter((s) => s.group === group)
              .map((s) => {
                const isCleared = cleared.has(s.key);
                return (
                  <div key={s.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={s.key}>{s.label}</Label>
                      <Badge variant={s.configured && !isCleared ? 'default' : 'secondary'}>
                        {isCleared ? 'will clear' : s.configured ? `set (${s.source})` : 'not set'}
                      </Badge>
                    </div>
                    {s.options ? (
                      <Select
                        value={draft[s.key] ?? s.display ?? ''}
                        onValueChange={(v) => setDraft({ ...draft, [s.key]: v })}
                      >
                        <SelectTrigger id={s.key} aria-label={s.label}>
                          <SelectValue placeholder="(default)" />
                        </SelectTrigger>
                        <SelectContent>
                          {s.options.map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        id={s.key}
                        type={s.secret ? 'password' : 'text'}
                        autoComplete="off"
                        placeholder={s.display ?? (s.secret ? 'Paste token' : '')}
                        value={draft[s.key] ?? (s.secret ? '' : (s.display ?? ''))}
                        onChange={(e) => {
                          setDraft({ ...draft, [s.key]: e.target.value });
                          if (cleared.has(s.key)) {
                            const next = new Set(cleared);
                            next.delete(s.key);
                            setCleared(next);
                          }
                        }}
                      />
                    )}
                    {s.source === 'ui' && !isCleared && (
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs text-destructive"
                        onClick={() => {
                          const rest = { ...draft };
                          delete rest[s.key];
                          setDraft(rest);
                          setCleared(new Set(cleared).add(s.key));
                        }}
                      >
                        Remove saved value
                      </Button>
                    )}
                  </div>
                );
              })}
          </div>
        </Card>
      ))}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {saved && (
        <Alert>
          <AlertDescription>Settings saved.</AlertDescription>
        </Alert>
      )}
    </>
  );
}
