export function healthPayload() {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'OmniAds Backend',
    version: '1.0.0',
  };
}
