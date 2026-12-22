import { GoogleGenAI } from '@google/genai';

export const APP_VERSION = '4.8.0';
export const APP_RELEASE_DATE = '22/12/2026';
export const APP_CODENAME = 'Global Trade Operating Platform V4.8 (V4.9 RC)';

export const ALLOWED_CATEGORIES = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
  'unknown',
] as const;

export const ALLOWED_INCOTERMS = ['FOB', 'CIF', 'DDP', 'EXW'] as const;
export const ALLOWED_LANGS = ['vi', 'en', 'zh', 'ja', 'ko'] as const;

export type ValidCategory = (typeof ALLOWED_CATEGORIES)[number];
export type ValidIncoterm = (typeof ALLOWED_INCOTERMS)[number];
export type ValidLang = (typeof ALLOWED_LANGS)[number];

export interface ValidatedSourcingBrief {
  category: ValidCategory;
  productKeywords: string[];
  specifications: string;
  quantity: number;
  unit: string;
  targetPriceUsd: number;
  destinationCountry: string;
  deliveryDeadline: string;
  requiredCertifications: string[];
  oemOdmRequired: boolean;
  preferredIncoterm: ValidIncoterm;
  summaryVi: string;
  summaryEn: string;
}

export const SOURCING_SCHEMA = {
  type: 'object',
  properties: {
    category: { type: 'string', enum: [...ALLOWED_CATEGORIES] },
    productKeywords: { type: 'array', items: { type: 'string' } },
    specifications: { type: 'string' },
    quantity: { type: 'number' },
    unit: { type: 'string' },
    targetPriceUsd: { type: 'number' },
    destinationCountry: { type: 'string' },
    deliveryDeadline: { type: 'string' },
    requiredCertifications: { type: 'array', items: { type: 'string' } },
    oemOdmRequired: { type: 'boolean' },
    preferredIncoterm: { type: 'string', enum: [...ALLOWED_INCOTERMS] },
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

// Sliding-window rate limit (per IP/user) + daily usage guard
const rateWindowMap = new Map<string, number[]>();
const dailyQuotaMap = new Map<string, { day: string; count: number }>();
const RATE_LIMIT_MAX = 15;
const RATE_WINDOW_MS = 60_000;
const DAILY_QUOTA_DEFAULT = Number(process.env.AI_DAILY_LIMIT_PER_USER) || 50;
const AI_TIMEOUT_MS = 18_000;

export function checkRateAndQuota(key: string): {
  allowed: boolean;
  reason?: 'RATE_LIMITED' | 'DAILY_QUOTA_EXCEEDED';
  retryAfterSec: number;
  remainingToday: number;
} {
  const now = Date.now();
  const timestamps = (rateWindowMap.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - timestamps[0])) / 1000));
    return { allowed: false, reason: 'RATE_LIMITED', retryAfterSec, remainingToday: 0 };
  }

  const today = new Date().toISOString().slice(0, 10);
  const existingDaily = dailyQuotaMap.get(key);
  const dailyCount = existingDaily && existingDaily.day === today ? existingDaily.count : 0;
  if (dailyCount >= DAILY_QUOTA_DEFAULT) {
    return {
      allowed: false,
      reason: 'DAILY_QUOTA_EXCEEDED',
      retryAfterSec: 3600,
      remainingToday: 0,
    };
  }

  timestamps.push(now);
  rateWindowMap.set(key, timestamps);
  dailyQuotaMap.set(key, { day: today, count: dailyCount + 1 });

  return {
    allowed: true,
    retryAfterSec: 0,
    remainingToday: Math.max(0, DAILY_QUOTA_DEFAULT - (dailyCount + 1)),
  };
}

function getSafeString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function getSafeNumber(val: unknown, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.min(max, Math.max(min, val));
}

function getSafeStringList(val: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

/**
 * Runtime schema validator for untrusted AI JSON output.
 * Never passes malformed or out-of-range fields to clients.
 */
export function validateAiSourcingOutput(raw: unknown): ValidatedSourcingBrief | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  const rawCategory = getSafeString(obj.category, 40, 'unknown');
  const category: ValidCategory = (ALLOWED_CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as ValidCategory)
    : 'unknown';

  const rawIncoterm = getSafeString(obj.preferredIncoterm, 10, 'FOB').toUpperCase();
  const preferredIncoterm: ValidIncoterm = (ALLOWED_INCOTERMS as readonly string[]).includes(rawIncoterm)
    ? (rawIncoterm as ValidIncoterm)
    : 'FOB';

  return {
    category,
    productKeywords: getSafeStringList(obj.productKeywords, 12, 48),
    specifications: getSafeString(obj.specifications, 400),
    quantity: getSafeNumber(obj.quantity, 0, 10_000_000),
    unit: getSafeString(obj.unit, 30, 'pcs') || 'pcs',
    targetPriceUsd: getSafeNumber(obj.targetPriceUsd, 0, 1_000_000),
    destinationCountry: getSafeString(obj.destinationCountry, 80),
    deliveryDeadline: getSafeString(obj.deliveryDeadline, 60),
    requiredCertifications: getSafeStringList(obj.requiredCertifications, 10, 40),
    oemOdmRequired: Boolean(obj.oemOdmRequired),
    preferredIncoterm,
    summaryVi: getSafeString(
      obj.summaryVi,
      400,
      'Đã trích xuất yêu cầu thu mua từ mô tả của bạn.',
    ),
    summaryEn: getSafeString(
      obj.summaryEn,
      400,
      'Structured sourcing brief extracted from your input.',
    ),
  };
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

export function buildHealthPayload() {
  return {
    status: 'ok',
    service: 'VietSource Global API',
    version: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    environment: process.env.APP_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
    aiSourcingConfigured: Boolean(getGeminiClient()),
    aiAuthRequired: process.env.AI_REQUIRE_AUTH === 'true',
    paymentsMode: 'sandbox_disabled',
    timestamp: new Date().toISOString(),
  };
}

export function buildVersionPayload() {
  return {
    version: `v${APP_VERSION}`,
    semver: APP_VERSION,
    releaseDate: APP_RELEASE_DATE,
    codename: APP_CODENAME,
    releaseCandidate: 'v4.9.0-rc.1',
  };
}

export async function verifyOptionalFirebaseBearerToken(
  authHeader: string | undefined,
): Promise<{ uid: string | null; email: string | null; verified: boolean }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { uid: null, email: null, verified: false };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  const webApiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
  if (!idToken || idToken.length < 40 || !webApiKey) {
    return { uid: null, email: null, verified: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (!resp.ok) return { uid: null, email: null, verified: false };
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return { uid: null, email: null, verified: false };
    return {
      uid: user.localId,
      email: user.email || null,
      verified: Boolean(user.emailVerified),
    };
  } catch {
    return { uid: null, email: null, verified: false };
  }
}

export interface SourcingApiResponse {
  status: number;
  body: Record<string, unknown>;
}

export async function handleAiSourcingRequest(params: {
  prompt: unknown;
  lang: unknown;
  authHeader?: string;
  clientIp: string;
}): Promise<SourcingApiResponse> {
  const lang: ValidLang = (ALLOWED_LANGS as readonly string[]).includes(String(params.lang))
    ? (String(params.lang) as ValidLang)
    : 'vi';
  const isVi = lang === 'vi';

  const rawPrompt = typeof params.prompt === 'string' ? params.prompt.trim() : '';
  if (rawPrompt.length < 8 || rawPrompt.length > 2000) {
    return {
      status: 400,
      body: {
        error: 'INVALID_INPUT',
        message: isVi
          ? 'Mô tả nhu cầu thu mua phải dài từ 8 đến 2.000 ký tự.'
          : 'Sourcing brief must be between 8 and 2,000 characters.',
      },
    };
  }

  const requireAuth = process.env.AI_REQUIRE_AUTH === 'true';
  const tokenInfo = await verifyOptionalFirebaseBearerToken(params.authHeader);
  if (requireAuth && !tokenInfo.uid) {
    return {
      status: 401,
      body: {
        error: 'AUTH_REQUIRED',
        message: isVi
          ? 'Vui lòng đăng nhập để sử dụng AI Tìm nguồn (hoặc dùng nút Lọc theo quy tắc không cần đăng nhập).'
          : 'Please sign in to use AI Sourcing (or use the non-AI rule matcher without signing in).',
      },
    };
  }

  const quotaKey = tokenInfo.uid ? `uid:${tokenInfo.uid}` : `ip:${params.clientIp}`;
  const rate = checkRateAndQuota(quotaKey);
  if (!rate.allowed) {
    return {
      status: 429,
      body: {
        error: rate.reason || 'RATE_LIMITED',
        message:
          rate.reason === 'DAILY_QUOTA_EXCEEDED'
            ? isVi
              ? 'Đã đạt hạn mức yêu cầu AI trong ngày. Bạn vẫn có thể lọc tức thì bằng quy tắc từ khóa bên dưới.'
              : 'Daily AI sourcing quota reached. You can still use the deterministic keyword matcher below.'
            : isVi
              ? `Quá giới hạn tốc độ AI. Vui lòng thử lại sau ${rate.retryAfterSec} giây.`
              : `AI rate limit exceeded. Retry in ${rate.retryAfterSec}s.`,
        retryAfterSec: rate.retryAfterSec,
      },
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error: 'AI_NOT_CONFIGURED',
        message: isVi
          ? 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hãy dùng nút "Lọc bằng quy tắc từ khóa (không dùng AI)" để đối chiếu trực tiếp danh mục thật.'
          : 'GEMINI_API_KEY is not configured on the server. Use the explicit non-AI keyword matcher below to filter real catalog records.',
      },
    };
  }

  try {
    const systemInstruction = [
      'You are the VietSource Global B2B Sourcing Requirement Parser.',
      'Extract structured sourcing requirements strictly from the buyer text (supports VI, EN, ZH, JA, KO).',
      'NEVER invent supplier names, factory certificates, prices, capacity, inventory, or unstated claims.',
      'If quantity or targetPriceUsd is not explicitly stated, output 0.',
      'If deliveryDeadline or destinationCountry is not stated, output an empty string.',
      'Choose category strictly from the provided enum (or "unknown" if unclear).',
      'Choose preferredIncoterm defaulting to "FOB" if unspecified.',
    ].join(' ');

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => reject(new Error('AI_REQUEST_TIMEOUT')), AI_TIMEOUT_MS);
    });

    const aiPromise = ai.interactions.create({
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

    const interaction = await Promise.race([aiPromise, timeoutPromise]);
    if (timeoutHandle) clearTimeout(timeoutHandle);

    const outputText =
      typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
    if (!outputText) {
      return {
        status: 502,
        body: {
          error: 'AI_EMPTY_OUTPUT',
          message: isVi
            ? 'Dịch vụ AI trả về kết quả rỗng. Vui lòng thử diễn đạt lại.'
            : 'AI service returned an empty output. Please rephrase your brief.',
        },
      };
    }

    const rawParsed = JSON.parse(outputText) as unknown;
    const validated = validateAiSourcingOutput(rawParsed);
    if (!validated) {
      return {
        status: 502,
        body: {
          error: 'AI_SCHEMA_INVALID',
          message: isVi
            ? 'Kết quả AI không đạt kiểm định cấu trúc dữ liệu. Hãy thử lọc bằng quy tắc từ khóa.'
            : 'AI output failed runtime schema validation. Please use the rule-based matcher.',
        },
      };
    }

    return {
      status: 200,
      body: {
        source: 'gemini-helium-server',
        extracted: validated,
        remainingToday: rate.remainingToday,
        authenticated: Boolean(tokenInfo.uid),
        processedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Upstream AI error';
    console.error('[aiSourcingHandler] error:', msg);
    const isTimeout = msg === 'AI_REQUEST_TIMEOUT';
    return {
      status: isTimeout ? 504 : 502,
      body: {
        error: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        message: isTimeout
          ? isVi
            ? 'Yêu cầu AI quá thời gian chờ (18s). Vui lòng thử lại hoặc dùng bộ lọc quy tắc.'
            : 'AI request timed out (18s). Please retry or use the rule-based matcher.'
          : isVi
            ? 'Không thể kết nối dịch vụ AI lúc này. Bạn có thể dùng bộ lọc quy tắc bên dưới.'
            : 'AI service temporarily unavailable. You can use the rule-based matcher below.',
      },
    };
  }
}
