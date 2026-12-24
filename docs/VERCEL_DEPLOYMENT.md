# Vercel Deployment Acceptance (`https://vietsource.vercel.app/`)

## Live Probe Results (2026-12-24, Pre-Push Baseline)
| Path | HTTP Status | Content-Type | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `200` | `text/html; charset=utf-8` | OK |
| `/?page=b2b`, `suppliers`, `rfq`, `retail`, `wiki`, `workspace` | `200` | `text/html; charset=utf-8` | OK (SPA routing works) |
| `/favicon.ico` | `200` | `image/vnd.microsoft.icon` | OK |
| `/manifest.webmanifest` | `200` | `application/manifest+json` | OK |
| `/sw.js` | `200` | `application/javascript` | OK (`no-cache` header set) |
| `/robots.txt` | `200` | `text/plain` | OK |
| `/sitemap.xml` | `200` | `application/xml` | OK |
| `/api/health` | **`500`** | `text/plain` | `FUNCTION_INVOCATION_FAILED` (fixed locally — redeploy needed) |
| `/api/version` | **`500`** | `text/plain` | `FUNCTION_INVOCATION_FAILED` (fixed locally — redeploy needed) |
| `POST /api/ai/sourcing` | **`500`** | `text/plain` | `FUNCTION_INVOCATION_FAILED` (fixed locally — redeploy needed) |
| `/api/nonexistent-endpoint` | `404` | `text/plain` | Expected 404 |

## Root Cause of Vercel `/api/*` 500 Errors & Fix Applied
- **Root cause**: `package.json` specifies `"type": "module"`. On Node 22 ESM serverless runtime, extensionless imports (`import ... from '../server/aiSourcingHandler'`) throw `ERR_MODULE_NOT_FOUND` at cold start (reproduced locally in Node `v22.24.0`).
- **Fix applied**:
  - `api/health.ts` & `api/version.ts`: converted to standalone zero-dependency Node ESM handlers using standard `IncomingMessage`/`ServerResponse`.
  - `api/ai/sourcing.ts`: added fast `AI_DISABLED_DEMO` short-circuit (returns HTTP 503 JSON without loading `@google/genai`), explicit `.js` dynamic import when enabled, and safe JSON error boundary.
  - `vercel.json`: removed redundant `/api/(.*)` self-rewrite rule.
- **Verified locally**: Direct handler invocations return `/api/health` `200`, `/api/version` `200`, and `/api/ai/sourcing` `503`.

## Environment Variables (Names Only — No Secrets)
- Required for Demo/Pilot: **None** (paid AI and live payments stay disabled by default).
- Optional Server Flags: `AI_ENABLED` (`false`), `AI_MODEL` (`gemini-helium`), `AI_ALLOW_ANON` (`false`), `AI_REQUIRE_EMAIL_VERIFIED` (`false`), `GEMINI_API_KEY` (only if `AI_ENABLED=true`).
- Optional Client Flags: `VITE_APP_ENV` (`demo` / `staging` / `live`), `VITE_FLAG_REAL_PAYMENTS` (`false`), `VITE_FLAG_REAL_ESCROW` (`false`), `VITE_FLAG_REAL_FACTORING` (`false`), `VITE_FLAG_REAL_CREDIT` (`false`).

## Post-Deploy Acceptance Step
After syncing to GitHub `main` and Vercel finishes building, re-run:
```bash
curl -i https://vietsource.vercel.app/api/health
curl -i https://vietsource.vercel.app/api/version
curl -i -X POST -H "Content-Type: application/json" -d '{"prompt":"Need 20 tons coffee","lang":"en"}' https://vietsource.vercel.app/api/ai/sourcing
```
Expect `200`, `200`, and `503` (`AI_DISABLED_DEMO`) with `application/json`.
