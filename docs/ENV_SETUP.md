# Environment Setup Guide (V4.8 / V4.9 RC)

## Server-Side Environment Variables (NEVER prefix with `VITE_`)
| Variable | Required for Demo? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | No (graceful `503` fallback) | Gemini API key for `POST /api/ai/sourcing`. Kept exclusively server-side. |
| `APP_ENV` | No (defaults `development`) | `demo`, `staging`, or `live`. |
| `AI_REQUIRE_AUTH` | No (defaults `false`) | Set `"true"` in production to require verified Firebase Bearer token for AI calls. |
| `AI_DAILY_LIMIT_PER_USER` | No (defaults `50`) | Per-user/IP daily AI request cap. |
| `FIREBASE_WEB_API_KEY` | Only when `AI_REQUIRE_AUTH=true` | Public Firebase Web API key used for server-side ID token lookup (`accounts:lookup`). |

## Client-Side Public Flags (`.env.example`)
- `VITE_APP_ENV`: `demo` | `staging` | `live`
- `VITE_FLAG_AI_SOURCING`, `VITE_FLAG_SMART_TRADE_ROOM`, `VITE_FLAG_GROWTH_PLANS`, `VITE_FLAG_ECOSYSTEM_ADAPTERS`, `VITE_FLAG_TRADE_SERVICES`, `VITE_FLAG_BUYING_OFFICE`, `VITE_FLAG_ONBOARDING`, `VITE_FLAG_EXPORT_COLLECTIONS`
- Financial safety locks (**keep `false` until regulated providers are contracted**): `VITE_FLAG_REAL_PAYMENTS`, `VITE_FLAG_REAL_ESCROW`, `VITE_FLAG_REAL_FACTORING`, `VITE_FLAG_REAL_CREDIT`.
