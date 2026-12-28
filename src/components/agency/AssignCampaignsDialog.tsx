'use client';

import { useState } from 'react';
import { ErrorNote, errorText } from '@/components/agency/ErrorNote';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import apiClient from '@/lib/api-client';
import type { ClientDetail } from '@/lib/types';
import { platformName } from '@/lib/utils';

interface Option {
  id: string;
  name: string;
  platform: string;
  clientId: string | null;
}

export function AssignCampaignsDialog({ clientId, onSaved }: { clientId: string; onSaved: (client: ClientDetail) => void }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const url = `/api/v1/clients/${clientId}/campaigns`;

  const show = async (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setError(null);
    try {
      const rows = await apiClient.get<Option[]>(url);
      setOptions(rows);
      setChosen(rows.filter((r) => r.clientId === clientId).map((r) => r.id));
    } catch (err) {
      setError(errorText(err));
    }
  };

  const save = async () => {
    try {
      onSaved(await apiClient.put<ClientDetail>(url, { campaignIds: chosen }));
      setOpen(false);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => void show(next)}>
      <DialogTrigger asChild>
        <Button variant="outline">Choose campaigns</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose campaigns</DialogTitle>
          <DialogDescription>A campaign belongs to one client. Ticking it here moves it to this client.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-3">
          {options.map((o) => (
            <li key={o.id} className="flex items-center gap-3">
              <Checkbox
                id={o.id}
                checked={chosen.includes(o.id)}
                onCheckedChange={(on) => setChosen((ids) => (on === true ? [...ids, o.id] : ids.filter((i) => i !== o.id)))}
              />
              <Label htmlFor={o.id}>
                {o.name} <span className="text-muted-foreground">on {platformName(o.platform)}</span>
                {o.clientId && o.clientId !== clientId && <span className="text-muted-foreground"> (with another client)</span>}
              </Label>
            </li>
          ))}
        </ul>
        <ErrorNote message={error} />
        <Button onClick={() => void save()}>Save campaigns</Button>
      </DialogContent>
    </Dialog>
  );
}
