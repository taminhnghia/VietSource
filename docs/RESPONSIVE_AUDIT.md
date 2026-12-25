# Responsive Audit — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Root Causes Resolved
1. **768px Header Overflow (`177–186px`, CI run `51565524374`)**: Rebuilt `src/components/Header.tsx` into 4 clean breakpoint tiers (`<768px` drawer + bottom tabs, `768–1023px` 3 compact links + `More` overflow menu, `1024–1279px` compact desktop labels, `>=1280px` full expanded labels). No global `overflow-x: hidden`.
2. **30s Responsive Test Timeout (CI run `51572649008`: 10 pass / 2 fail)**: The single test executed 62 full `page.goto()` reloads + 62×120ms sleeps. Split into **5 independent parameterized tests** grouped by viewport tier, navigating once per route per group, with capped `document.fonts.ready` (1.5s) + `requestAnimationFrame` synchronization and `45s` per-group budgets.

## 2. Parameterized 10-Breakpoint Matrix (`tests/e2e/vietsource-smoke.spec.ts`)
Strict acceptance threshold: **`<= 4px` document horizontal overflow**.

| Group Test Name | Viewports | Languages | Routes Checked |
| :--- | :--- | :--- | :--- |
| `mobile-small` | `360x740`, `390x844` | `vi`, `en` | `b2b`, `suppliers`, `retail`, `rfq`, `wiki`, `workspace` (VI) + `b2b`, `suppliers` (EN) |
| `mobile-large` | `414x896`, `640x800` | `vi` | `b2b`, `suppliers`, `retail`, `rfq`, `wiki`, `workspace` |
| `tablet-boundary` | `767x900`, `768x1024` | `vi`, `en` | `b2b`, `suppliers`, `retail`, `rfq`, `wiki`, `workspace` (VI) + `b2b`, `suppliers` (EN) |
| `tablet-landscape` | `820x1180`, `1024x768` | `vi`, `en` | `b2b`, `suppliers`, `retail`, `rfq`, `wiki`, `workspace` (VI) + `b2b`, `suppliers` (EN) |
| `desktop` | `1280x800`, `1440x900` | `vi`, `en` | `b2b`, `suppliers`, `retail`, `rfq`, `wiki`, `workspace` (VI) + `b2b`, `suppliers` (EN) |

## 3. Additional Validations
- Header Sign In button bounding-box clip check on every route/viewport/language.
- Exact DOM offender diagnostics (`tag`, `className`, `rectLeft`, `rectRight`, `rectWidth`, `overflowPx`).
- Interactive mobile navigation drawer (`390px`) and tablet `More` overflow menu (`768px`) navigation checks.
- **Execution status**: Pending GitHub Actions Chromium re-run after sync (no Chromium binary in container).
