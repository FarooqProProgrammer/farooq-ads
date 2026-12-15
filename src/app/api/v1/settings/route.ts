import { HttpError, json, parseBody, route } from '@/server/http';
import { isKnownKey, listSettings, saveSettings } from '@/server/services/app-settings';
import { updateSettingsBody } from '@/server/validation';
import { SETTING_GROUPS } from '@/server/settings-registry';

export const dynamic = 'force-dynamic';

/** Secret values are never returned: only whether they are set and a masked hint. */
export const GET = route(
  async ({ db }) => json({ groups: SETTING_GROUPS, settings: await listSettings(db) }),
  { auth: 'admin' },
);

export const PUT = route(
  async ({ req, db, user }) => {
    const { values } = await parseBody(req, updateSettingsBody);
    const unknown = Object.keys(values).filter((k) => !isKnownKey(k));
    if (unknown.length) throw new HttpError(422, `Unknown setting: ${unknown.join(', ')}`);
    await saveSettings(db, values, user.userId);
    return json({ groups: SETTING_GROUPS, settings: await listSettings(db) });
  },
  { auth: 'admin' },
);
