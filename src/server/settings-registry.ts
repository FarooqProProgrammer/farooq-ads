export type SettingGroup = 'agency' | 'ai' | 'google' | 'meta' | 'tiktok' | 'whatsapp';

export interface SettingDef {
  key: string;
  label: string;
  group: SettingGroup;
  /** Secrets are never returned by the API, only a masked hint. */
  secret: boolean;
  help?: string;
  options?: readonly string[];
}

export const SETTING_GROUPS: Record<SettingGroup, { title: string; description: string }> = {
  agency: { title: 'Your agency', description: 'Printed on every invoice you send.' },
  ai: { title: 'AI provider', description: 'Used to generate recommendations. Without a key the app uses mock data.' },
  google: { title: 'Google Ads', description: 'Credentials for your Google Ads account.' },
  meta: { title: 'Meta Ads', description: 'Credentials for Facebook / Instagram ads.' },
  tiktok: { title: 'TikTok Ads', description: 'Credentials for your TikTok advertiser account.' },
  whatsapp: { title: 'WhatsApp Business', description: 'Cloud API credentials for WhatsApp messaging.' },
};

export const SETTING_DEFS: readonly SettingDef[] = [
  { key: 'AGENCY_NAME', label: 'Agency name', group: 'agency', secret: false },
  { key: 'AGENCY_LOGO_URL', label: 'Logo URL (https)', group: 'agency', secret: false },
  { key: 'AGENCY_ADDRESS', label: 'Address', group: 'agency', secret: false },
  { key: 'AGENCY_EMAIL', label: 'Billing email', group: 'agency', secret: false },
  { key: 'AGENCY_PHONE', label: 'Phone', group: 'agency', secret: false },
  { key: 'AGENCY_PAYMENT_INSTRUCTIONS', label: 'Payment instructions (bank, account no.)', group: 'agency', secret: false },

  { key: 'AI_PROVIDER', label: 'Provider', group: 'ai', secret: false, options: ['anthropic', 'openai'] },
  { key: 'ANTHROPIC_API_KEY', label: 'Anthropic API key', group: 'ai', secret: true },
  { key: 'ANTHROPIC_MODEL', label: 'Anthropic model', group: 'ai', secret: false },
  { key: 'OPENAI_API_KEY', label: 'OpenAI API key', group: 'ai', secret: true },
  { key: 'OPENAI_MODEL', label: 'OpenAI model', group: 'ai', secret: false },
  { key: 'AI_MAX_REQUESTS_PER_HOUR', label: 'Max AI requests / hour', group: 'ai', secret: false },
  { key: 'AI_MOCK_MODE', label: 'Mock mode (true/false)', group: 'ai', secret: false, options: ['true', 'false'] },

  { key: 'GOOGLE_ADS_DEVELOPER_TOKEN', label: 'Developer token', group: 'google', secret: true },
  { key: 'GOOGLE_ADS_CLIENT_ID', label: 'OAuth client ID', group: 'google', secret: false },
  { key: 'GOOGLE_ADS_CLIENT_SECRET', label: 'OAuth client secret', group: 'google', secret: true },
  { key: 'GOOGLE_ADS_REFRESH_TOKEN', label: 'Refresh token', group: 'google', secret: true },
  { key: 'GOOGLE_ADS_CUSTOMER_ID', label: 'Customer ID', group: 'google', secret: false },

  { key: 'META_ADS_ACCESS_TOKEN', label: 'Access token', group: 'meta', secret: true },
  { key: 'META_ADS_ACCOUNT_ID', label: 'Ad account ID', group: 'meta', secret: false },

  { key: 'TIKTOK_ADS_ACCESS_TOKEN', label: 'Access token', group: 'tiktok', secret: true },
  { key: 'TIKTOK_ADS_ADVERTISER_ID', label: 'Advertiser ID', group: 'tiktok', secret: false },

  { key: 'WHATSAPP_ACCESS_TOKEN', label: 'Access token', group: 'whatsapp', secret: true },
  { key: 'WHATSAPP_PHONE_NUMBER_ID', label: 'Phone number ID', group: 'whatsapp', secret: false },
];

export const SETTING_KEYS = SETTING_DEFS.map((d) => d.key);
export const findSettingDef = (key: string) => SETTING_DEFS.find((d) => d.key === key);
