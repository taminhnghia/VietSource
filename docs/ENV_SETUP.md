# Environment Setup Guide (VietSource Global V4.4)

## 1. Local / AI Studio Server-Side Variables (`.env`)
Copy `.env.example` and configure runtime secrets on the server **never** in client bundles:
- `GEMINI_API_KEY` — Required for `POST /api/ai/sourcing` (`gemini-helium` via `@google/genai`). If omitted, the API returns HTTP `503 AI_NOT_CONFIGURED` cleanly and buyers can use the explicit non-AI keyword matcher.
- `APP_URL` — Public base URL of the running instance.
- `PORT` — HTTP server port (defaults to `3000`).

## 2. Optional Client Feature Flags (`VITE_*`)
- `VITE_APP_ENV` — `demo` (default) | `staging` | `live`
- `VITE_FLAG_AI_SOURCING` — `true` | `false`
- `VITE_FLAG_SMART_TRADE_ROOM` — `true` | `false`
- `VITE_FLAG_GROWTH_PLANS` — `true` | `false`
- `VITE_FLAG_ECOSYSTEM_ADAPTERS` — `true` | `false`
- `VITE_FLAG_REAL_PAYMENTS` — Locked `false` unless `VITE_APP_ENV=live` AND explicitly enabled.

## 3. Vercel Deployment
- Framework preset: **Vite**
- Build command: `npm run build` (outputs `dist/`)
- SPA fallback & security headers are pre-configured in `vercel.json`.
- For `/api/ai/sourcing` on Vercel, deploy `server.ts` to a Node host (or port `/api/ai/sourcing` to a Vercel Serverless Function) and configure `GEMINI_API_KEY` in Vercel Environment Variables.
