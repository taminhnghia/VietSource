import type { IncomingMessage, ServerResponse } from 'http';

type VercelRequest = IncomingMessage & {
  body?: { prompt?: unknown; lang?: unknown } | string;
};

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export default async function handler(req: VercelRequest, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  let parsedBody: { prompt?: unknown; lang?: unknown } = {};
  if (req.body && typeof req.body === 'object') {
    parsedBody = req.body;
  } else if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as { prompt?: unknown; lang?: unknown };
    } catch {
      sendJson(res, 400, { error: 'INVALID_JSON' });
      return;
    }
  }

  const lang = parsedBody.lang === 'vi' ? 'vi' : 'en';
  const aiEnabled = String(process.env.AI_ENABLED || 'false').toLowerCase() === 'true';

  // Fast zero-dependency safety lock: never load @google/genai when AI is disabled in demo/pilot mode
  if (!aiEnabled) {
    sendJson(res, 503, {
      error: 'AI_DISABLED_DEMO',
      fallbackRecommended: true,
      message:
        lang === 'vi'
          ? 'Gọi AI trả phí được tắt mặc định trong chế độ demo/thí điểm (AI_ENABLED=false). Vui lòng dùng bộ lọc quy tắc đa ngôn ngữ bên dưới.'
          : 'Paid AI calls are disabled by default in public demo mode (AI_ENABLED=false). Use the deterministic multilingual rule matcher below instead.',
    });
    return;
  }

  try {
    const { handleAiSourcingRequest } = await import('../../server/aiSourcingHandler.js');
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') ||
      req.socket?.remoteAddress ||
      'unknown';

    const result = await handleAiSourcingRequest({
      prompt: parsedBody.prompt,
      lang: parsedBody.lang,
      authHeader:
        typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined,
      clientIp,
    });
    sendJson(res, result.status, result.body);
  } catch (err) {
    console.error('[/api/ai/sourcing] handler error:', err);
    sendJson(res, 503, {
      error: 'AI_HANDLER_UNAVAILABLE',
      fallbackRecommended: true,
      message:
        lang === 'vi'
          ? 'Dịch vụ AI hiện không khả dụng trên máy chủ. Vui lòng sử dụng bộ lọc quy tắc.'
          : 'AI service is temporarily unavailable. Please use the deterministic rule matcher.',
    });
  }
}
