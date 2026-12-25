# Incident Response Guide — VietSource Global (`V5.9`)

## Severity Levels & Target Response
| Severity | Definition | Target Initial Response | Example |
|----------|------------|-------------------------|---------|
| **SEV-1 (Critical)** | Security breach, cross-tenant data exposure, or full production outage | < 1 hour | Unauthorized Firestore read/write, leaked secret, `/api/health` down |
| **SEV-2 (High)** | Core workflow blocked for pilot users | < 4 hours | Login broken, Smart Trade Room stuck, Vercel 500 spike |
| **SEV-3 (Medium)** | Partial feature defect with workaround | < 24 hours | Single-view overflow, delayed KPI refresh |
| **SEV-4 (Low)** | Cosmetic/UX polish | Weekly triage | Copy typo, minor alignment |

## Immediate Containment Steps
1. **Confirm & Freeze**: Record timestamp, affected route/endpoint, Vercel deployment ID, and affected UID/org ID (never paste tokens/PII in public issues).
2. **Rollback Vercel Deployment (if code regression)**: In Vercel Dashboard → Deployments → promote the last verified deployment (e.g., `CZcZxeG4K7RDh5tQsUBavwg1T4jk` or `Cxa42fkkqZ5D2UkAnDzAQM3KhXPN`).
3. **Revoke Compromised Access**:
   - Remove rogue admin UID from `/admins/{uid}` immediately.
   - Keep `AI_ENABLED=false` and `PAYMENTS_MODE=sandbox_disabled` until verified safe.
   - Rotate any exposed server secret in Vercel Environment Variables and redeploy.
4. **Harden Firestore Rules**: Patch `firestore.rules`, run `bun run lint:rules` + CI `firestore-emulator-tests` (50+20 checks), and deploy updated rules.
5. **Post-Incident Review**: Record root cause, affected scope, fix commit SHA, and preventive regression test in `/docs/KNOWN_ISSUES.md` and `/pilot_feedback` (`category: security` or `bug`).
