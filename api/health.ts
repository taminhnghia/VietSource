import type { IncomingMessage, ServerResponse } from 'http';

const APP_VERSION = '4.8.0';
const APP_RELEASE_DATE = '23/12/2026';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
    return;
  }

  const aiEnabledFlag = String(process.env.AI_ENABLED || 'false').toLowerCase() === 'true';
  const aiModelConfigured = String(process.env.AI_MODEL || 'gemini-helium').trim();
  const payload = {
    status: 'ok',
    service: 'VietSource Global API',
    version: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || 'production',
    aiEnabledFlag,
    aiSourcingConfigured: Boolean(aiEnabledFlag && process.env.GEMINI_API_KEY),
    aiModelConfigured,
    aiAuthRequired: String(process.env.AI_ALLOW_ANON || 'false').toLowerCase() !== 'true',
    aiEmailVerificationRequired:
      String(process.env.AI_REQUIRE_EMAIL_VERIFIED || 'false').toLowerCase() === 'true',
    quotaStoreDistributed: false,
    paymentsMode: 'sandbox_disabled',
    timestamp: new Date().toISOString(),
  };

  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(payload));
}
