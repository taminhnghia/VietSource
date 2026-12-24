import type { IncomingMessage, ServerResponse } from 'http';

const APP_SEMVER = '4.8.0';
const APP_RELEASE_DATE = '23/12/2026';
const APP_RELEASE_CANDIDATE = 'v5.9.0-rc.1';
const APP_CODENAME = 'Vietnam Global Sourcing & Trade Operating System (V5.9 RC1)';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
    return;
  }

  const payload = {
    version: `v${APP_SEMVER}`,
    semver: APP_SEMVER,
    releaseDate: APP_RELEASE_DATE,
    codename: APP_CODENAME,
    releaseCandidate: APP_RELEASE_CANDIDATE,
  };

  res.statusCode = 200;
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(payload));
}
