import type { IncomingMessage, ServerResponse } from 'http';
import { buildCanonicalHealthPayload } from '../src/lib/configContract.ts';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
    return;
  }

  const payload = buildCanonicalHealthPayload(process.env, {
    quotaStoreDistributed: false,
  });

  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(payload));
}
