# Vercel Deployment Architecture (`v4.8.0` / `v4.9.0-rc.2`)

## Dual Runtime Compatibility
Shared handler module: `server/aiSourcingHandler.ts`.
1. **Local / AI Studio Express (`server.ts`)**: Port `3000`, Vite dev middleware, explicit JSON `404` for unknown `/api/*` routes.
2. **Vercel Serverless Functions**:
   - `api/health.ts` → `GET /api/health`
   - `api/version.ts` → `GET /api/version`
   - `api/ai/sourcing.ts` → `POST /api/ai/sourcing`

## Verified Local Express Smoke Responses (2026-12-23)
- `GET /api/health` → **HTTP 200** JSON (`status: "ok"`, `aiEnabledFlag: false`, `paymentsMode: "sandbox_disabled"`).
- `GET /api/version` → **HTTP 200** JSON (`version: "v4.8.0"`, `releaseCandidate: "v4.9.0-rc.2"`).
- `POST /api/ai/sourcing` → **HTTP 503** JSON (`error: "AI_DISABLED_DEMO"`, `fallbackRecommended: true`).
- `GET /api/nonexistent` → **HTTP 404** JSON (`error: "API_NOT_FOUND"` — never HTML SPA fallback).

## SPA Rewrite & Function Limits (`vercel.json`)
- `/api/(.*)` routes exclusively to serverless handlers with `Cache-Control: no-store, no-cache, must-revalidate, private`.
- Serverless timeout: `25s` (upstream AI aborted at `18s`).
- Non-API, non-asset routes fall back to `/index.html` for deep links.

## Safe Demo Configuration (Zero Paid Keys Required)
- Leave `AI_ENABLED="false"` (default) and `GEMINI_API_KEY` unset for public demo deployments.
- Frontend gracefully offers one-click **Multilingual Rule Match** fallback (`VI/EN/ZH/JA/KO`).
- Never expose private keys via `VITE_*` variables.
