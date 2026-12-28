'use client';

import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import apiClient from '@/lib/api-client';
import { cn, formatDate, formatLabel } from '@/lib/utils';
import { useCurrentUser } from '@/lib/use-current-user';

interface WhatsAppSubscription {
  optedIn: boolean;
  phoneNumber: string;
}

interface WhatsAppMessage {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  createdAt: string;
  messageText: string;
  aiResponse?: string | null;
}

export default function WhatsAppPage() {
  const userId = useCurrentUser()?.userId;
  const [subscription, setSubscription] = useState<WhatsAppSubscription | null>(null);
  const [conversations, setConversations] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [notice, setNotice] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      try {
        const [sub, conv] = await Promise.all([
          apiClient.get<WhatsAppSubscription>(`/api/v1/whatsapp/subscription/${userId}`).catch(() => null),
          apiClient.get<WhatsAppMessage[]>(`/api/v1/whatsapp/conversation/${userId}`).catch(() => []),
        ]);
        setSubscription(sub);
        setConversations(conv);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [userId, refreshKey]);

  const run = async (label: string, action: () => Promise<unknown>, success?: string) => {
    try {
      await action();
      if (success) setNotice(success);
      setRefreshKey((k) => k + 1);
    } catch (error) {
      console.error(`Error ${label}:`, error);
    }
  };

  const subscribe = () => run('subscribing', () => apiClient.post('/api/v1/whatsapp/subscribe', { userId, phoneNumber }));
  const unsubscribe = () => run('unsubscribing', () => apiClient.post('/api/v1/whatsapp/unsubscribe', { userId }));
  const sendTestDigest = () =>
    run(
      'sending digest',
      () =>
        apiClient.post('/api/v1/whatsapp/digest/send', {
          userId,
          digestData: {
            kpis: { spend: 1250, revenue: 5000, roas: 4.0 },
            alerts: [{ title: 'Test alert' }],
            recommendations: [{ title: 'Test recommendation' }],
          },
        }),
      'Test digest sent!',
    );

  if (loading) return <PageLoading />;

  return (
    <>
      <PageHeader eyebrow="Automate" title="WhatsApp Command Center" description="Receive actionable insights and control your campaigns via WhatsApp." />

      {notice && (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Card className="rise p-6">
        <h2 className="display text-xl font-medium">Subscription Status</h2>
        {subscription?.optedIn ? (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3">
              <Badge className="rounded-sm">Active</Badge>
              <span className="num text-sm">{subscription.phoneNumber}</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={sendTestDigest}>
                Send Test Digest
              </Button>
              <Button size="sm" variant="outline" onClick={unsubscribe}>
                Unsubscribe
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="max-w-[56ch] text-sm text-muted-foreground">
              Subscribe to receive daily digests and quick action buttons via WhatsApp
            </p>
            <div className="flex flex-wrap gap-2">
              <Input
                type="tel"
                placeholder="+1234567890"
                className="max-w-xs"
                aria-label="Phone number"
                autoComplete="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
              <Button onClick={subscribe}>Subscribe</Button>
            </div>
          </div>
        )}
      </Card>

      <section aria-labelledby="msgs-h" className="space-y-4">
        <h2 id="msgs-h" className="display text-xl font-medium">
          Recent Messages
        </h2>
        {conversations.length === 0 ? (
          <EmptyState icon={MessageCircle} title="No messages yet" description="Digests and replies show up here as a conversation." />
        ) : (
          <ul className="space-y-3">
            {conversations.map((conv, i) => (
              <li
                key={conv.id}
                className={cn(
                  'rise max-w-[80%] rounded-md border p-3',
                  conv.direction === 'OUTBOUND' ? 'ml-auto bg-secondary' : 'bg-card',
                )}
                style={{ '--i': i } as React.CSSProperties}
              >
                <div className="mb-1 flex items-center gap-2">
                  <Badge variant="outline" className="rounded-sm">{formatLabel(conv.direction)}</Badge>
                  <span className="num text-xs text-muted-foreground">{formatDate(conv.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                </div>
                <p className="text-sm">{conv.messageText}</p>
                {conv.aiResponse && (
                  <div className="mt-2 border-t pt-2 text-sm text-muted-foreground">
                    <strong>AI Response:</strong> {conv.aiResponse}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
