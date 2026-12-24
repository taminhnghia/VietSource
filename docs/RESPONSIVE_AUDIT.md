# Responsive Layout Audit (`v4.8.0` / `v5.9.0-rc.1`)

Date: 2026-12-24
Horizontal Overflow Tolerance: **≤ 4px** (NO global `overflow-x: hidden` used).

## Confirmed CI Failures Addressed (Run `51294016963`)
1. **Desktop responsive overflow (`98px`) & Mobile responsive overflow (`99px`)**:
   - Both Playwright projects (`desktop-chromium` and `mobile-chromium`) execute the 5-viewport loop starting at `360px`.
   - **Root Cause #1 (`src/App.tsx`)**: The utility toolbar action container (`flex items-center gap-1.5 shrink-0`) held 7 `whitespace-nowrap` controls (including the always-visible `"Cài ứng dụng"` label in `PWAInstallButton.tsx`), totaling ~458–459px on a `360px` viewport.
   - **Root Cause #2 (`src/components/GlobalSearchBar.tsx`)**: Forced `flex-1 min-w-[240px] sm:min-w-[300px]` without `w-full min-w-0`.
   - **Root Cause #3 (`src/components/MatchNotificationBell.tsx`)**: Popover used `absolute right-0 w-[320px]`, which could clip outside narrow mobile viewports.
   - **Root Cause #4 (`B2BMarketplaceView.tsx`, `SuppliersDirectoryView.tsx`, `RetailMallView.tsx`, `WikiGuideView.tsx`)**: Horizontal scroll bars and product-card action rows lacked `min-w-0` / `flex-wrap`.

## Fixes Applied
- `src/App.tsx`: added `min-w-0` to `<main>` and utility bar; enabled `flex-wrap` on controls and action button rows; constrained mobile `<select>` max widths (`max-w-[92px]` / `max-w-[82px]` below `sm:`).
- `src/components/PWAInstallButton.tsx`: icon-only below `sm:` with preserved `aria-label` and `title`.
- `src/components/GlobalSearchBar.tsx`: changed to `w-full min-w-0 sm:flex-1 sm:min-w-[260px] max-w-xl`.
- `src/components/MatchNotificationBell.tsx`: switched mobile popover to `fixed inset-x-3 top-20 w-auto max-w-[calc(100vw-1.5rem)]`.
- `src/components/B2BMarketplaceView.tsx`: allowed hero CTAs to wrap (`min-w-0 text-center`), added `min-w-0 max-w-full flex-1` to category filter strip, and added `flex-wrap min-w-0` to product card button rows.
- `src/components/SuppliersDirectoryView.tsx`, `RetailMallView.tsx`, `WikiGuideView.tsx`: added `min-w-0 w-full max-w-full` to horizontal tab/category scrollers.

## Playwright Instrumentation Added
`tests/e2e/vietsource-smoke.spec.ts` now audits `/`, `/?page=b2b`, `/?page=suppliers`, `/?page=rfq`, `/?page=retail`, and `/?page=wiki` at **360px, 390px, 768px, 1024px, and 1440px**, logging exact offending DOM elements (`tag`, `className`, `rectLeft`, `rectRight`, `rectWidth`, `overflowPx`) if overflow exceeds `4px`.

> **Verification Status**: Browser binary unavailable in AI Studio container (`BROWSER_MISSING`). Re-run `playwright-e2e` in GitHub Actions after syncing to confirm 0px–4px overflow on live Chromium.
