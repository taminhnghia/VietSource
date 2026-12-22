# Vercel Deployment Architecture (V4.8 / V4.9 RC)

## Dual Runtime Compatibility
VietSource Global runs identically in two environments via a shared backend module (`server/aiSourcingHandler.ts`):
1. **Google AI Studio / Local Express Dev (`server.ts`)**: Runs on port `3000` with Vite dev middleware and explicit JSON 404 fallback for unknown `/api/*` paths.
2. **Vercel Serverless Production**:
   - `api/health.ts` → `GET /api/health`
   - `api/version.ts` → `GET /api/version`
   - `api/ai/sourcing.ts` → `POST /api/ai/sourcing`

## SPA Rewrite & API Isolation (`vercel.json`)
- `/api/(.*)` explicitly routes to `/api/$1` and sets `Cache-Control: no-store, no-cache, must-revalidate, private`.
- All other non-asset routes fall back to `/index.html` for deep-linked SPA navigation (`?page=`, `?product=`, `?supplier=`, `?category=`, `?rfq=`).
- Serverless function timeout is configured to `25s` (`aiSourcingHandler` aborts upstream AI requests at `18s`).

## Missing API Keys & Zero-Cost Demo Phase
- Deploying without `GEMINI_API_KEY` does **not** break the app: `/api/health` reports `aiSourcingConfigured: false` and `POST /api/ai/sourcing` returns HTTP `503 AI_NOT_CONFIGURED`.
- Users can immediately switch to the explicit non-AI **Multilingual Rule Match** fallback button (`VI/EN/ZH/JA/KO`).
