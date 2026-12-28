# List every third-party key in the env template

What: `.env.example` names every key the Settings page accepts (AI, Google Ads, Meta, TikTok, WhatsApp),
and `docker-compose.yml` passes them to the app. Values stay empty.
Why: the ad and WhatsApp keys were missing from both.

## Plan
- [x] Test that each key in `settings-registry.ts` is in both files
- [x] Add the keys to `.env.example` and `docker-compose.yml`
