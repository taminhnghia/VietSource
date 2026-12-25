# Vercel Deployment Acceptance (`https://vietsource.vercel.app/`)

## Live Cold & Warm Probe Results (Executed 2026-12-25 — **ALL PASS**)
| Path | Cold (Pass 1) | Warm (Pass 2) | Content-Type | Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/health` | `200` (`0.52s`) | `200` (`0.24s`) | `application/json; charset=utf-8` | **PASS** |
| `GET /api/version` | `200` (`0.44s`) | `200` (`0.24s`) | `application/json; charset=utf-8` | **PASS** |
| `POST /api/ai/sourcing` | `503` | — | `application/json; charset=utf-8` | **PASS** (`AI_DISABLED_DEMO`) |
| `GET /api/nonexistent-endpoint` | `404` (`0.24s`) | `404` (`0.06s`) | `text/plain; charset=utf-8` | **PASS** (Expected 404) |
| `GET /favicon.ico` | `200` (`0.57s`) | `200` (`0.06s`) | `image/vnd.microsoft.icon` | **PASS** |
| `GET /manifest.webmanifest` | `200` (`0.44s`) | `200` (`0.13s`) | `application/manifest+json` | **PASS** |
| `GET /sw.js` | `200` (`0.43s`) | `200` (`0.06s`) | `application/javascript` | **PASS** |
| `GET /robots.txt` | `200` (`0.24s`) | `200` (`0.07s`) | `text/plain; charset=utf-8` | **PASS** |
| `GET /sitemap.xml` | `200` (`0.43s`) | `200` (`0.08s`) | `application/xml` | **PASS** |
| `GET /` & `GET /?page=workspace` | `200` (`0.25s`/`0.06s`) | `200` (`0.06s`/`0.07s`) | `text/html; charset=utf-8` | **PASS** |

## Confirmed Live JSON Payloads (2026-12-25)
- `/api/health`: `status: "ok"`, `version: "4.8.0"`, `releaseDate: "23/12/2026"`, `environment: "production"`, `aiEnabledFlag: false`, `aiAuthRequired: true`, `paymentsMode: "sandbox_disabled"`.
- `/api/version`: `version: "v4.8.0"`, `semver: "4.8.0"`, `releaseCandidate: "v5.9.0-rc.1"`.
- `POST /api/ai/sourcing`: `503` — `error: "AI_DISABLED_DEMO"`, `fallbackRecommended: true`.

## Root Cause Permanently Resolved
Mega Prompt 07 replaced extensionless ESM relative imports in `/api/health.ts` and `/api/version.ts` with standalone zero-dependency Node ESM handlers, added a fast `AI_DISABLED_DEMO` short-circuit + explicit `.js` dynamic import in `/api/ai/sourcing.ts`, and removed the redundant `/api/(.*)` self-rewrite in `vercel.json`. Both cold and warm serverless invocations now succeed with zero `FUNCTION_INVOCATION_FAILED` errors.

## Environment Variables (Names Only — No Secrets)
- Required for Demo/Pilot: **None**.
- Optional Server Flags: `AI_ENABLED` (`false`), `AI_MODEL` (`gemini-helium`), `AI_ALLOW_ANON` (`false`), `AI_REQUIRE_EMAIL_VERIFIED` (`false`), `GEMINI_API_KEY` (only if `AI_ENABLED=true`).
- Optional Client Flags: `VITE_APP_ENV`, `VITE_FLAG_REAL_PAYMENTS`, `VITE_FLAG_REAL_ESCROW`, `VITE_FLAG_REAL_FACTORING`, `VITE_FLAG_REAL_CREDIT`.
