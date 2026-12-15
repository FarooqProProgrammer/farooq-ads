'use client';

import { useEffect, useState } from 'react';
import { PageLoading } from '@/components/common/PageLoading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import apiClient from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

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
  const userId = useAuthStore((s) => s.user?.userId);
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">WhatsApp Command Center</h1>
        <p className="text-muted-foreground">Receive actionable insights and control your campaigns via WhatsApp</p>
      </div>

      {notice && (
        <div role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">
          {notice}
        </div>
      )}

      <div className="grid gap-6">
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Subscription Status</h2>
          {subscription?.optedIn ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-800">Active</Badge>
                <span className="text-sm">{subscription.phoneNumber}</span>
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
            <div className="space-y-4">
              <p className="text-muted-foreground">Subscribe to receive daily digests and quick action buttons via WhatsApp</p>
              <div className="flex gap-2">
                <Input
                  type="tel"
                  placeholder="+1234567890"
                  className="max-w-xs"
                  aria-label="Phone number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
                <Button onClick={subscribe}>Subscribe</Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Recent Messages</h2>
          <div className="space-y-3">
            {conversations.length === 0 ? (
              <p className="text-muted-foreground">No messages yet</p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={cn('max-w-[80%] rounded-lg p-3', conv.direction === 'OUTBOUND' ? 'ml-auto bg-blue-50' : 'bg-gray-50')}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <Badge variant="outline">{conv.direction}</Badge>
                    <span className="text-xs text-muted-foreground">{new Date(conv.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm">{conv.messageText}</p>
                  {conv.aiResponse && (
                    <div className="mt-2 border-t pt-2 text-sm text-muted-foreground">
                      <strong>AI Response:</strong> {conv.aiResponse}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
