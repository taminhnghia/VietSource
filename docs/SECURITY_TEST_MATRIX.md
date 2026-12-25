# Security Test Matrix (46 Executable Scenarios)

Run in CI via GitHub Actions (`.github/workflows/security-tests.yml`):
- Java Runtime: **Eclipse Temurin JDK 25**
- Node.js Runtime: **22 LTS**
- Firebase CLI: **pinned `firebase-tools@16.0.1`**
- Config: `/firebase.json` (`host: 127.0.0.1`, `port: 8080`, `singleProjectMode: true`)
- Isolated Project: `demo-vietsource-test`

| Suite | Count | Coverage |
|---|---|---|
| Dirty Dozen (#1–#12) | 12 | Privilege escalation, ghost fields, cross-account PII, unverified admin spoof, fake verification, ID poisoning, orphan products, catalog hijack, escrow shortcut, terminal state reopen, DoW oversized payload, pre-accepted quote on closed RFQ |
| Extended V4.4–V4.8 (#13–#26) | 14 | Cross-tenant orders, role mutation, verification spoof update, quote price tamper, order amount tamper, factoring self-approval, blanket PO tranche jump, private inquiry message leak, staff escalation, cross-room read, audit log delete, live mode spoof, fake service verification, buying office self-approval |
| Positive Auth (#27–#30, #38) | 5 | Valid buyer room read, supplier room message, buyer audit append, admin sourcing request update, buyer sandbox service order create |
| V4.9–V5.4 Enterprise (#31–#37) | 7 | Trade room `senderRole` impersonation, cross-org member injection, partner self-approval, partner self-referral, non-admin commission ledger create, ledger delete (even admin), service order live financial mode spoof |
| V5.5–V5.9 Concurrency, Org, Tenant & Feedback (#39–#46) | 8 | Active org member read allowed (#39), non-member org read denied (#40), stale Trade Room `revisionNumber` update denied (#41), cross-org `procurement_requisitions` create denied (#42), cross-tenant `import_batches` create denied (#43), non-owner read private `pilot_feedback` denied (#44), non-admin self-resolved `pilot_feedback` create denied (#45), non-admin delete `pilot_feedback` denied (#46) |
| **Total** | **46** | **All 46 implemented as live `assertFails`/`assertSucceeds` assertions in `firestore.rules.test.ts`** |

> **Update (SMP12, 2026-12-25):** The live suite in `firestore.rules.test.ts` has expanded to **50 executable security scenarios** (46 listed above + 4 additional `/pilot_cohorts` & hardened isolation assertions) and **PASSED** in GitHub Actions run [`51811557471`](https://github.com/taminhnghia/VietSource/actions/runs/51811557471) (job `160177525012`, JDK 25 / Node 22). The local container does not include Java (`JAVA_MISSING`), so emulator runs remain verified in CI.
