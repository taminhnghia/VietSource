import { GoogleGenAI } from '@google/genai';

export const APP_VERSION = '4.8.0';
export const APP_RELEASE_DATE = '23/12/2026';
export const APP_CODENAME = 'Vietnam Global Sourcing & Trade Operating System (V5.9 RC1)';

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
export const ALLOWED_AI_MODELS = ['gemini-helium', 'gemini-2.5-flash'] as const;

export type ValidCategory = (typeof ALLOWED_CATEGORIES)[number];
export type ValidIncoterm = (typeof ALLOWED_INCOTERMS)[number];
export type ValidLang = (typeof ALLOWED_LANGS)[number];
export type AllowedAiModel = (typeof ALLOWED_AI_MODELS)[number];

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

/**
 * Pluggable quota store interface so serverless deployments can swap in
 * distributed Redis/Upstash/Firestore counters without altering handler logic.
 */
export interface QuotaCheckResult {
  allowed: boolean;
  reason?: 'RATE_LIMITED' | 'DAILY_QUOTA_EXCEEDED';
  retryAfterSec: number;
  remainingToday: number;
}

export interface QuotaStore {
  checkAndConsume(key: string): QuotaCheckResult;
  readonly isDistributed: boolean;
}

const RATE_LIMIT_MAX = 15;
const RATE_WINDOW_MS = 60_000;
const AI_TIMEOUT_MS = 18_000;

export class InMemoryQuotaStore implements QuotaStore {
  readonly isDistributed = false;
  private rateWindowMap = new Map<string, number[]>();
  private dailyQuotaMap = new Map<string, { day: string; count: number }>();

  constructor(private dailyLimit: number = Number(process.env.AI_DAILY_LIMIT_PER_USER) || 30) {}

  checkAndConsume(key: string): QuotaCheckResult {
    const now = Date.now();
    const timestamps = (this.rateWindowMap.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
    if (timestamps.length >= RATE_LIMIT_MAX) {
      const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - timestamps[0])) / 1000));
      return { allowed: false, reason: 'RATE_LIMITED', retryAfterSec, remainingToday: 0 };
    }

    const today = new Date().toISOString().slice(0, 10);
    const existingDaily = this.dailyQuotaMap.get(key);
    const dailyCount = existingDaily && existingDaily.day === today ? existingDaily.count : 0;
    if (dailyCount >= this.dailyLimit) {
      return {
        allowed: false,
        reason: 'DAILY_QUOTA_EXCEEDED',
        retryAfterSec: 3600,
        remainingToday: 0,
      };
    }

    timestamps.push(now);
    this.rateWindowMap.set(key, timestamps);
    this.dailyQuotaMap.set(key, { day: today, count: dailyCount + 1 });

    return {
      allowed: true,
      retryAfterSec: 0,
      remainingToday: Math.max(0, this.dailyLimit - (dailyCount + 1)),
    };
  }
}

let activeQuotaStore: QuotaStore = new InMemoryQuotaStore();

export function setQuotaStore(store: QuotaStore): void {
  activeQuotaStore = store;
}

export function checkRateAndQuota(key: string): QuotaCheckResult {
  return activeQuotaStore.checkAndConsume(key);
}

export function resolveConfiguredAiModel(): AllowedAiModel {
  const requested = (process.env.AI_MODEL || '').trim();
  if ((ALLOWED_AI_MODELS as readonly string[]).includes(requested)) {
    return requested as AllowedAiModel;
  }
  return 'gemini-helium';
}

export function isPaidAiEnabled(): boolean {
  // Strictly disabled by default in public demo deployments unless explicitly opted in.
  return process.env.AI_ENABLED === 'true';
}

function isStrictBoundedString(val: unknown, maxLen: number): val is string {
  return typeof val === 'string' && val.length <= maxLen;
}

function isStrictStringArray(val: unknown, maxItems: number, maxLen: number): val is string[] {
  return (
    Array.isArray(val) &&
    val.length <= maxItems &&
    val.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= maxLen)
  );
}

/**
 * Strict runtime schema validator for untrusted AI JSON output.
 * Rejects malformed booleans, numbers, arrays, and unknown enums instead of silently coercing.
 */
export function validateAiSourcingOutput(raw: unknown): ValidatedSourcingBrief | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  if (
    typeof obj.category !== 'string' ||
    !(ALLOWED_CATEGORIES as readonly string[]).includes(obj.category)
  ) {
    return null;
  }
  if (
    typeof obj.preferredIncoterm !== 'string' ||
    !(ALLOWED_INCOTERMS as readonly string[]).includes(obj.preferredIncoterm.toUpperCase())
  ) {
    return null;
  }
  if (typeof obj.oemOdmRequired !== 'boolean') {
    return null;
  }
  if (
    typeof obj.quantity !== 'number' ||
    !Number.isFinite(obj.quantity) ||
    obj.quantity < 0 ||
    obj.quantity > 10_000_000
  ) {
    return null;
  }
  if (
    typeof obj.targetPriceUsd !== 'number' ||
    !Number.isFinite(obj.targetPriceUsd) ||
    obj.targetPriceUsd < 0 ||
    obj.targetPriceUsd > 1_000_000
  ) {
    return null;
  }
  if (!isStrictStringArray(obj.productKeywords, 12, 48)) return null;
  if (!isStrictStringArray(obj.requiredCertifications, 10, 40)) return null;
  if (!isStrictBoundedString(obj.specifications, 400)) return null;
  if (!isStrictBoundedString(obj.unit, 30) || !obj.unit.trim()) return null;
  if (!isStrictBoundedString(obj.destinationCountry, 80)) return null;
  if (!isStrictBoundedString(obj.deliveryDeadline, 60)) return null;
  if (!isStrictBoundedString(obj.summaryVi, 400) || !obj.summaryVi.trim()) return null;
  if (!isStrictBoundedString(obj.summaryEn, 400) || !obj.summaryEn.trim()) return null;

  return {
    category: obj.category as ValidCategory,
    productKeywords: obj.productKeywords.map((s) => s.trim()),
    specifications: obj.specifications.trim(),
    quantity: obj.quantity,
    unit: obj.unit.trim(),
    targetPriceUsd: obj.targetPriceUsd,
    destinationCountry: obj.destinationCountry.trim(),
    deliveryDeadline: obj.deliveryDeadline.trim(),
    requiredCertifications: obj.requiredCertifications.map((s) => s.trim()),
    oemOdmRequired: obj.oemOdmRequired,
    preferredIncoterm: obj.preferredIncoterm.toUpperCase() as ValidIncoterm,
    summaryVi: obj.summaryVi.trim(),
    summaryEn: obj.summaryEn.trim(),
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
    environment:
      process.env.APP_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV || 'development',
    aiEnabledFlag: isPaidAiEnabled(),
    aiSourcingConfigured: isPaidAiEnabled() && Boolean(getGeminiClient()),
    aiModelConfigured: resolveConfiguredAiModel(),
    aiAuthRequired: process.env.AI_ALLOW_ANONYMOUS !== 'true',
    aiEmailVerificationRequired: process.env.AI_REQUIRE_VERIFIED_EMAIL === 'true',
    quotaStoreDistributed: activeQuotaStore.isDistributed,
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
    releaseCandidate: 'v5.9.0-rc.1',
  };
}

export async function verifyOptionalFirebaseBearerToken(
  authHeader: string | undefined,
): Promise<{
  uid: string | null;
  email: string | null;
  authenticated: boolean;
  emailVerified: boolean;
}> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { uid: null, email: null, authenticated: false, emailVerified: false };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  const webApiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
  if (!idToken || idToken.length < 40 || !webApiKey) {
    return { uid: null, email: null, authenticated: false, emailVerified: false };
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
    if (!resp.ok) {
      return { uid: null, email: null, authenticated: false, emailVerified: false };
    }
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) {
      return { uid: null, email: null, authenticated: false, emailVerified: false };
    }
    return {
      uid: user.localId,
      email: user.email || null,
      authenticated: true,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return { uid: null, email: null, authenticated: false, emailVerified: false };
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

  // Disabled by default in public demo deployments to prevent unbudgeted paid AI usage
  if (!isPaidAiEnabled()) {
    return {
      status: 503,
      body: {
        error: 'AI_DISABLED_DEMO',
        fallbackRecommended: true,
        message: isVi
          ? 'Chế độ Demo công khai đang khóa gọi AI trả phí theo mặc định (AI_ENABLED=false). Hãy sử dụng nút "Lọc bằng quy tắc đa ngôn ngữ (không dùng AI)" để đối chiếu trực tiếp danh mục.'
          : 'Paid AI calls are disabled by default in public demo mode (AI_ENABLED=false). Use the deterministic multilingual rule matcher below instead.',
      },
    };
  }

  const allowAnonymous = process.env.AI_ALLOW_ANONYMOUS === 'true';
  const requireVerifiedEmail = process.env.AI_REQUIRE_VERIFIED_EMAIL === 'true';
  const tokenInfo = await verifyOptionalFirebaseBearerToken(params.authHeader);

  if (!allowAnonymous && !tokenInfo.authenticated) {
    return {
      status: 401,
      body: {
        error: 'AUTH_REQUIRED',
        message: isVi
          ? 'Vui lòng đăng nhập tài khoản để sử dụng AI Tìm nguồn trả phí (hoặc dùng nút lọc quy tắc miễn phí bên dưới).'
          : 'Please sign in before invoking paid AI Sourcing (or use the free rule-based matcher below).',
      },
    };
  }

  if (requireVerifiedEmail && tokenInfo.authenticated && !tokenInfo.emailVerified) {
    return {
      status: 403,
      body: {
        error: 'EMAIL_NOT_VERIFIED',
        message: isVi
          ? 'Vui lòng xác minh địa chỉ email trước khi gọi AI Tìm nguồn.'
          : 'Please verify your email address before calling AI Sourcing.',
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
        fallbackRecommended: true,
        message: isVi
          ? 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hãy dùng nút "Lọc bằng quy tắc đa ngôn ngữ (không dùng AI)" để đối chiếu trực tiếp danh mục.'
          : 'GEMINI_API_KEY is not configured on the server. Use the explicit non-AI multilingual matcher below.',
      },
    };
  }

  const model = resolveConfiguredAiModel();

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
      model,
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
            ? 'Kết quả AI không đạt kiểm định cấu trúc dữ liệu nghiêm ngặt. Hãy thử lọc bằng quy tắc từ khóa.'
            : 'AI output failed strict runtime schema validation. Please use the rule-based matcher.',
        },
      };
    }

    return {
      status: 200,
      body: {
        source: `${model}-server`,
        extracted: validated,
        remainingToday: rate.remainingToday,
        authenticated: tokenInfo.authenticated,
        emailVerified: tokenInfo.emailVerified,
        quotaDistributed: activeQuotaStore.isDistributed,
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
