import { describe, expect, it } from 'bun:test';
import {
  ALLOWED_AI_MODELS,
  buildHealthPayload,
  buildVersionPayload,
  handleAiSourcingRequest,
  InMemoryQuotaStore,
  resolveConfiguredAiModel,
} from '../../server/aiSourcingHandler';
import {
  deriveRoomIdForOrder,
  makeIdempotencyKey,
  resolveTradeRoomRole,
} from '../../src/services/tradeRoomService';
import type { EscrowOrder } from '../../src/types';

describe('API Health, Version & Safety Gate Tests', () => {
  it('returns valid health payload with sandbox payments locked', () => {
    const payload = buildHealthPayload();
    expect(payload.status).toBe('ok');
    expect(payload.paymentsMode).toBe('sandbox_disabled');
    expect(payload.quotaStoreDistributed).toBe(false);
    expect(typeof payload.timestamp).toBe('string');
    expect((ALLOWED_AI_MODELS as readonly string[]).includes(payload.aiModelConfigured)).toBe(true);
  });

  it('returns honest version payload at v4.8.0 / v5.9.0-rc.1', () => {
    const v = buildVersionPayload();
    expect(v.version).toBe('v4.8.0');
    expect(v.semver).toBe('4.8.0');
    expect(v.releaseCandidate).toBe('v5.9.0-rc.1');
  });

  it('rejects too-short and oversized sourcing prompts with HTTP 400', async () => {
    const shortRes = await handleAiSourcingRequest({
      prompt: 'hi',
      lang: 'en',
      clientIp: '127.0.0.1',
    });
    expect(shortRes.status).toBe(400);
    expect(shortRes.body.error).toBe('INVALID_INPUT');

    const longRes = await handleAiSourcingRequest({
      prompt: 'a'.repeat(2005),
      lang: 'vi',
      clientIp: '127.0.0.1',
    });
    expect(longRes.status).toBe(400);
    expect(longRes.body.error).toBe('INVALID_INPUT');
  });

  it('blocks paid AI by default in public demo mode with fallback guidance', async () => {
    const prev = process.env.AI_ENABLED;
    delete process.env.AI_ENABLED;
    try {
      const res = await handleAiSourcingRequest({
        prompt: 'Need 20 tons Robusta green coffee beans FOB Cat Lai',
        lang: 'en',
        clientIp: '127.0.0.1',
      });
      expect(res.status).toBe(503);
      expect(res.body.error).toBe('AI_DISABLED_DEMO');
      expect(res.body.fallbackRecommended).toBe(true);
    } finally {
      if (prev !== undefined) process.env.AI_ENABLED = prev;
    }
  });

  it('requires authentication when AI_ENABLED=true and anonymous access is disabled', async () => {
    const prevEnabled = process.env.AI_ENABLED;
    const prevAnon = process.env.AI_ALLOW_ANONYMOUS;
    process.env.AI_ENABLED = 'true';
    delete process.env.AI_ALLOW_ANONYMOUS;
    try {
      const res = await handleAiSourcingRequest({
        prompt: 'Source 5000 cotton shirts OEM FOB Hai Phong',
        lang: 'en',
        clientIp: '127.0.0.1',
      });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('AUTH_REQUIRED');
    } finally {
      if (prevEnabled !== undefined) process.env.AI_ENABLED = prevEnabled;
      else delete process.env.AI_ENABLED;
      if (prevAnon !== undefined) process.env.AI_ALLOW_ANONYMOUS = prevAnon;
    }
  });

  it('returns 503 AI_NOT_CONFIGURED when AI_ENABLED=true, anonymous allowed, but GEMINI_API_KEY missing', async () => {
    const prevEnabled = process.env.AI_ENABLED;
    const prevAnon = process.env.AI_ALLOW_ANONYMOUS;
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.AI_ENABLED = 'true';
    process.env.AI_ALLOW_ANONYMOUS = 'true';
    delete process.env.GEMINI_API_KEY;
    try {
      const res = await handleAiSourcingRequest({
        prompt: 'Need 1000 ceramic vases shipped CIF Rotterdam',
        lang: 'en',
        clientIp: '127.0.0.99',
      });
      expect(res.status).toBe(503);
      expect(res.body.error).toBe('AI_NOT_CONFIGURED');
    } finally {
      if (prevEnabled !== undefined) process.env.AI_ENABLED = prevEnabled;
      else delete process.env.AI_ENABLED;
      if (prevAnon !== undefined) process.env.AI_ALLOW_ANONYMOUS = prevAnon;
      else delete process.env.AI_ALLOW_ANONYMOUS;
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('restricts AI_MODEL strictly to allowlist', () => {
    const prev = process.env.AI_MODEL;
    process.env.AI_MODEL = 'untrusted-model-xyz';
    expect(resolveConfiguredAiModel()).toBe('gemini-helium');
    process.env.AI_MODEL = 'gemini-2.5-flash';
    expect(resolveConfiguredAiModel()).toBe('gemini-2.5-flash');
    if (prev !== undefined) process.env.AI_MODEL = prev;
    else delete process.env.AI_MODEL;
  });

  it('enforces daily quota exhaustion on InMemoryQuotaStore', () => {
    const store = new InMemoryQuotaStore(2);
    expect(store.checkAndConsume('uid:test1').allowed).toBe(true);
    expect(store.checkAndConsume('uid:test1').remainingToday).toBe(0);
    const blocked = store.checkAndConsume('uid:test1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe('DAILY_QUOTA_EXCEEDED');
  });
});

describe('Trade Room Concurrency, Idempotency & Tenant Isolation', () => {
  it('generates deterministic sanitized room IDs for the same order', () => {
    expect(deriveRoomIdForOrder('ord/01..evil$')).toBe(deriveRoomIdForOrder('ord/01..evil$'));
    expect(deriveRoomIdForOrder('ord/01..evil$')).toMatch(/^room_[a-zA-Z0-9_-]+$/);
  });

  it('generates unique collision-resistant idempotency keys under concurrent bursts', () => {
    const keys = new Set(Array.from({ length: 100 }, () => makeIdempotencyKey('msg')));
    expect(keys.size).toBe(100);
  });

  it('denies cross-tenant users from resolving any participant role inside a room', () => {
    const order = {
      id: 'ord_t1',
      buyerUid: 'tenantA_buyer',
      supplierOwnerUid: 'tenantA_supplier',
    } as EscrowOrder;
    expect(resolveTradeRoomRole(order, 'tenantB_buyer', false)).toBeNull();
    expect(resolveTradeRoomRole(order, 'tenantB_supplier', false)).toBeNull();
    expect(resolveTradeRoomRole(order, undefined, false)).toBeNull();
  });
});
