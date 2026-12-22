import type { Request, Response } from 'express';
import { handleAiSourcingRequest } from '../../server/aiSourcingHandler';

export default async function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
    req.socket?.remoteAddress ||
    'unknown';

  const result = await handleAiSourcingRequest({
    prompt: req.body?.prompt,
    lang: req.body?.lang,
    authHeader: typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined,
    clientIp,
  });

  res.status(result.status).json(result.body);
}
