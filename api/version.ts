import type { Request, Response } from 'express';
import { buildVersionPayload } from '../server/aiSourcingHandler';

export default function handler(req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  res.status(200).json(buildVersionPayload());
}
