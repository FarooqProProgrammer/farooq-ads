'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import apiClient, { ApiError } from '@/lib/api-client';

const copy = {
  login: {
    title: 'Welcome back',
    description: 'Sign in to see how your campaigns are performing.',
    submit: 'Sign in',
    busy: 'Signing in…',
    endpoint: '/api/v1/auth/login',
    alt: { text: 'New to OmniAds?', link: 'Create an account', href: '/register' },
    autocomplete: 'current-password',
  },
  register: {
    title: 'Create your account',
    description: 'Start tracking ad spend across every platform.',
    submit: 'Create account',
    busy: 'Creating account…',
    endpoint: '/api/v1/auth/register',
    alt: { text: 'Already have an account?', link: 'Sign in', href: '/login' },
    autocomplete: 'new-password',
  },
} as const;

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const c = copy[mode];
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await apiClient.post(c.endpoint, { email, password });
      router.replace('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="display text-3xl font-semibold">{c.title}</h1>
        <p className="text-sm text-muted-foreground">{c.description}</p>
      </div>

      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={c.autocomplete}
            required
            minLength={mode === 'register' ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === 'register' && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
        </div>
        <Button type="submit" className="w-full" disabled={busy || !email || !password}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          {busy ? c.busy : c.submit}
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {c.alt.text}{' '}
        <Link href={c.alt.href} className="font-medium text-primary underline-offset-4 hover:underline">
          {c.alt.link}
        </Link>
      </p>
    </div>
  );
}
