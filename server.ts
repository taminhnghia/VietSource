import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const APP_VERSION = '4.4.0';
const APP_RELEASE_DATE = '21/12/2026';

// In-memory rate limiter for /api/ai/* (per IP, sliding 60s window)
const aiRateMap = new Map<string, number[]>();
const AI_RATE_LIMIT_MAX = 15;
const AI_RATE_WINDOW_MS = 60_000;

function checkAiRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (aiRateMap.get(ip) || []).filter((ts) => now - ts < AI_RATE_WINDOW_MS);
  if (timestamps.length >= AI_RATE_LIMIT_MAX) {
    const oldest = timestamps[0];
    return { allowed: false, retryAfterSec: Math.ceil((AI_RATE_WINDOW_MS - (now - oldest)) / 1000) };
  }
  timestamps.push(now);
  aiRateMap.set(ip, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

const SOURCING_SCHEMA = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: [
        'agri_coffee',
        'wood_furniture',
        'garment_textile',
        'cnc_electronics',
        'ceramics_craft',
        'packaging_logistics',
        'unknown',
      ],
    },
    productKeywords: {
      type: 'array',
      items: { type: 'string' },
    },
    specifications: { type: 'string' },
    quantity: { type: 'number' },
    unit: { type: 'string' },
    targetPriceUsd: { type: 'number' },
    destinationCountry: { type: 'string' },
    deliveryDeadline: { type: 'string' },
    requiredCertifications: {
      type: 'array',
      items: { type: 'string' },
    },
    oemOdmRequired: { type: 'boolean' },
    preferredIncoterm: {
      type: 'string',
      enum: ['FOB', 'CIF', 'DDP', 'EXW'],
    },
    summaryVi: { type: 'string' },
    summaryEn: { type: 'string' },
  },
  required: [
    'category',
    'productKeywords',
    'specifications',
    'quantity',
    'unit',
    'targetPriceUsd',
    'destinationCountry',
    'deliveryDeadline',
    'requiredCertifications',
    'oemOdmRequired',
    'preferredIncoterm',
    'summaryVi',
    'summaryEn',
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API routes
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getGeminiClient());
    res.json({
      status: 'ok',
      service: 'VietSource Global API',
      version: APP_VERSION,
      releaseDate: APP_RELEASE_DATE,
      environment: process.env.NODE_ENV || 'development',
      aiSourcingConfigured: aiConfigured,
      paymentsMode: 'sandbox_disabled',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/version', (_req: Request, res: Response) => {
    res.json({
      version: `v${APP_VERSION}`,
      semver: APP_VERSION,
      releaseDate: APP_RELEASE_DATE,
      codename: 'Global Trade Ecosystem V4.4',
    });
  });

  // Server-side AI Sourcing Requirement Extractor (never fabricates suppliers/prices)
  app.post('/api/ai/sourcing', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkAiRateLimit(clientIp);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: `Quá giới hạn yêu cầu AI. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`,
        retryAfterSec: rate.retryAfterSec,
      });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const lang = req.body?.lang === 'en' ? 'en' : 'vi';

    if (rawPrompt.length < 8 || rawPrompt.length > 2000) {
      res.status(400).json({
        error: 'INVALID_INPUT',
        message:
          lang === 'vi'
            ? 'Mô tả nhu cầu thu mua phải dài từ 8 đến 2.000 ký tự.'
            : 'Sourcing brief must be between 8 and 2,000 characters.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message:
          lang === 'vi'
            ? 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bạn có thể dùng nút "Lọc bằng quy tắc từ khóa (không dùng AI)" bên dưới để tìm ngay trong danh mục thật.'
            : 'GEMINI_API_KEY is not configured on the server. You can use the explicit non-AI keyword matcher below to filter the catalog.',
      });
      return;
    }

    try {
      const systemInstruction = [
        'You are the VietSource Global B2B Sourcing Requirement Parser.',
        'Extract structured sourcing requirements strictly from the buyer text.',
        'NEVER invent supplier names, factory certificates, prices, inventory, or unstated claims.',
        'If a numeric value (quantity or targetPriceUsd) is not stated in the text, output 0.',
        'If deliveryDeadline or destinationCountry is not stated, output an empty string.',
        'Choose category strictly from the provided enum (or "unknown" if unclear).',
        'Choose preferredIncoterm defaulting to "FOB" if unspecified.',
      ].join(' ');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: rawPrompt,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SOURCING_SCHEMA,
        },
        store: false,
      });

      const outputText = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
      if (!outputText) {
        res.status(502).json({
          error: 'AI_EMPTY_OUTPUT',
          message:
            lang === 'vi'
              ? 'Dịch vụ AI trả về kết quả rỗng. Vui lòng thử diễn đạt lại.'
              : 'AI service returned an empty output. Please rephrase your brief.',
        });
        return;
      }

      const parsed = JSON.parse(outputText);
      res.json({
        source: 'gemini-helium-server',
        extracted: parsed,
        processedAt: new Date().toISOString(),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Upstream AI request failed';
      console.error('[/api/ai/sourcing] error:', msg);
      res.status(502).json({
        error: 'AI_UPSTREAM_ERROR',
        message:
          lang === 'vi'
            ? `Không thể kết nối dịch vụ AI lúc này (${msg.slice(0, 120)}).`
            : `AI service temporarily unavailable (${msg.slice(0, 120)}).`,
      });
    }
  });

  // In development, mount Vite middleware; in production serve built dist/
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VietSource Global v${APP_VERSION} listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
