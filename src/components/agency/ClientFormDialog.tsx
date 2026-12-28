'use client';

import { useState } from 'react';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Client } from '@/lib/types';

const CURRENCIES = ['PKR', 'USD', 'AED', 'SAR', 'GBP', 'EUR', 'INR', 'ARS'];

const TEXT_FIELDS = [
  ['name', 'Contact name'],
  ['company', 'Company'],
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['address', 'Address'],
] as const;

const MONEY_FIELDS = [
  ['monthlyBudget', 'Monthly ad budget'],
  ['feeFixed', 'Fixed fee per invoice'],
  ['feePercent', 'Fee, percent of ad spend'],
] as const;

const SELECTS = [
  ['currency', 'Currency', CURRENCIES.map((c) => [c, c])],
  ['billingMode', 'Who pays the ad platforms', [['AGENCY_PAYS', 'We pay, then bill the client'], ['CLIENT_PAYS', 'The client pays directly']]],
  ['status', 'Status', [['ACTIVE', 'Active'], ['PAUSED', 'Paused']]],
] as const;

type Form = Record<string, string>;

const toForm = (c?: Client): Form => ({
  name: c?.name ?? '',
  company: c?.company ?? '',
  phone: c?.phone ?? '',
  email: c?.email ?? '',
  address: c?.address ?? '',
  currency: c?.currency ?? 'PKR',
  billingMode: c?.billingMode ?? 'AGENCY_PAYS',
  status: c?.status ?? 'ACTIVE',
  monthlyBudget: c?.monthlyBudget?.toString() ?? '',
  feeFixed: c?.feeFixed ? String(c.feeFixed) : '',
  feePercent: c?.feePercent ? String(c.feePercent) : '',
});

/** Add or edit a client. `onSave` rejects to keep the dialog open with the message. */
export function ClientFormDialog({
  client,
  trigger,
  onSave,
}: {
  client?: Client;
  trigger: React.ReactNode;
  onSave: (body: Record<string, unknown>) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(() => toForm(client));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        ...form,
        monthlyBudget: form.monthlyBudget === '' ? null : Number(form.monthlyBudget),
        feeFixed: Number(form.feeFixed),
        feePercent: Number(form.feePercent),
      });
      setOpen(false);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setForm(toForm(client));
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{client ? 'Edit client' : 'Add client'}</DialogTitle>
          <DialogDescription>Fee terms are used to fill in new invoices.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {TEXT_FIELDS.map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{label}</Label>
              <Input id={key} required={key === 'name'} value={form[key]} onChange={(e) => set(key, e.target.value)} />
            </div>
          ))}
          {SELECTS.map(([key, label, options]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{label}</Label>
              <Select value={form[key]} onValueChange={(v) => set(key, v)}>
                <SelectTrigger id={key} aria-label={label}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {options.map(([value, text]) => (
                    <SelectItem key={value} value={value}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          {MONEY_FIELDS.map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{label}</Label>
              <Input id={key} type="number" min={0} step="0.01" value={form[key]} onChange={(e) => set(key, e.target.value)} />
            </div>
          ))}
          <div className="space-y-3 sm:col-span-2">
            <ErrorNote message={error} />
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save client'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
