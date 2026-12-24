# Responsive Audit — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Confirmed CI Failure Root Cause (`51565524374`)
At `768px` (`md:`), `Header.tsx` switched from mobile to a single-row desktop bar (`hidden md:flex items-center gap-7`) with 5 long Vietnamese `whitespace-nowrap shrink-0` labels, producing **177px–186px** horizontal overflow across every route:
- Homepage: `180px`
- B2B Marketplace: `180px`
- Suppliers Directory: `184px`
- Retail Marketplace: `186px`
- Wiki Center: `177px`

## 2. Rebuilt Breakpoint Architecture (`src/components/Header.tsx`)
No global `overflow-x: hidden` is used anywhere.

| Viewport Tier | Breakpoint | Navigation Behavior |
| :--- | :--- | :--- |
| Mobile | `< 768px` (`360, 390, 414, 640, 767px`) | Compact brand + hamburger Menu trigger (slide-down Navigation Drawer containing all 6 routes including Wiki) + Sign In button + native 5-tab bottom bar |
| Tablet | `768px – 1023px` (`768, 820px`) | Compact brand + 3 concise links (`Chợ sỉ`/`B2B`, `Mua lẻ`/`Retail`, `Nhà máy`/`Factories`) + **`More` overflow menu** (`RFQ`, `Console`, `Wiki`) + Sign In |
| Compact Desktop | `1024px – 1279px` (`1024px`) | All 5 core destinations with concise labels (`gap-3.5 text-[13px]`) + Sign In |
| Large Desktop | `>= 1280px` (`1280, 1440px`) | Full expanded navigation (`gap-6 text-sm`) with full translated labels + Sign In |

## 3. Additional Containment Checks
- Header inner container uses `w-full max-w-[1360px] min-w-0`.
- `<main>` and utility bar use `min-w-0`, wrapping controls cleanly on small screens.
- Horizontal category scrollers keep scrolling intentionally local (`min-w-0 max-w-full`).
- Keyboard navigation (`Escape` closes drawer/overflow menu; outside click closes overflow menu) and ARIA attributes (`aria-expanded`, `aria-controls`, `aria-haspopup`) verified in code.

## 4. Automated Test Matrix (`tests/e2e/vietsource-smoke.spec.ts`)
- **Acceptance tolerance**: `<= 4px` document horizontal overflow.
- **Tested widths (10)**: `360, 390, 414, 640, 767, 768, 820, 1024, 1280, 1440px`.
- **Languages**: Vietnamese (default) and English (`?lang=en`).
- **Assertions**: Overflow offenders with bounding rects, header Sign In button visibility bounds, mobile drawer open/navigate, and tablet `More` overflow menu open/navigate.
- **Execution status**: Pending GitHub Actions Chromium re-run (no Chromium binary inside container).
