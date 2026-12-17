# Al-Sabouni Digital Archive — Full-Site Audit (Before & After)

## 1. Executive Summary

Prior to this audit, sections had been built sequentially in isolation, resulting in flat repeated dark surfaces (`#11100e` across Hero/About/Library; `#000000` across Audio/Video/Contact/Footer), an overly heavy dark navbar slab over light sections, phantom uninstalled font names in CSS, visible developer/demo copy across search/books/video dialogs, invented placeholder contact details, a purely client-side contact form, and a `2px` horizontal overflow at `768×1024` tablet width.

Every defect below was resolved at the whole-page system level and verified in Chromium across all 5 target viewports (`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`) plus dedicated routes (`/videos`, `/404`) and unit tests (`node:test`).

---

## 2. Defect Log & Fixes Applied

| # | Area | Severity | Before (Defect Found) | After (Fix Applied) |
| --- | --- | --- | --- | --- |
| 1 | **Whole-Page Color Cadence** | High | Neighbouring sections shared identical flat grounds (`#11100e` repeated ×3; `#000000` repeated ×4). | Defined 9 distinct tonal surface tokens (`--surface-hero` through `--surface-footer`) so no two adjacent sections share a ground, linked by smooth gradient/luminance bridges. |
| 2 | **Navbar over Light Sections** | High | Heavy dark scrolled navbar bar (`rgb(24 22 19 / .72)`) clashed harshly over Warm Milk Fatwas and Digital Index. | Upgraded scrolled glass to lighter translucent frosted glass (`blur(18px) saturate(1.25)`), switching to warm frosted milk (`rgb(245 243 237 / .78)`) with dark ink links and bronze-filtered calligraphic logo over `.on-fatwas` and `.on-index`. |
| 3 | **Demo & Developer Copy in UI** | High | Visible `"الفهرس التجريبي"`, `"معاينة للفهرس"` (Hero search), `"قيد التوثيق"` / `"تصميم تمثيلي"` (Book detail), `"عرض تجريبي · المرحلة الأولى"` & `YOUTUBE_API_KEY` / `youtube-nocookie.com` strings (Video viewer & section). | Removed all demo/staging/env-var copy. Hero search now searches real Fatwas, Books, and sections via `searchHeroArchive` with direct click-to-open navigation. |
| 4 | **Video Live-Feed Bug** | High | `video-section.tsx` checked `payload.mode === 'youtube'`, whereas `/api/videos` returns `mode: 'live'`; `/videos` never fetched `/api/videos`. | Fixed `video-section.tsx` to accept `'live' \| 'youtube'`, wired `/videos` to hydrate from `/api/videos?limit=24`, and hid unconfigured YouTube channel CTA buttons cleanly. |
| 5 | **Invented Contact Details & Mock Form** | High | Displayed invented fallback phone (`+966 12 500 0000`) and email (`archive@alsabouni.org`); form submitted client-side only without backend handler. | Removed invented fallback contact values (env-driven only), built real `POST /api/contact` API route with shared validation, honeypot, rate limiting, and webhook support; form preserves inputs on error. |
| 6 | **Phantom Font Declarations** | Medium | CSS referenced uninstalled `"Thmanyah Sans"` and `"Thmanyah Serif Display"` across 6 stylesheets. | Standardized all stylesheets on `--font-display` (`"Markazi Text", Georgia, serif`) and `--font-body` (`"IBM Plex Sans Arabic", Arial, sans-serif`). |
| 7 | **Arabic `letter-spacing` Defect** | Medium | `.contact-info-label` applied `letter-spacing: 0.02em` to Arabic text (breaking connected cursive glyphs). | Removed `letter-spacing` completely. |
| 8 | **Digital Index Contrast & Frame** | Medium | Inactive index rows sat at `0.42` opacity; Sheikh portrait sat on a stark pure `#000` rounded box over cream. | Raised inactive row opacity to `0.62` (affordance `0.64`) and replaced `#000` stage backdrop with warm charcoal radial gradient + subtle hairline border. |
| 9 | **Mobile Video Top Clearance** | Medium | On `390×844` mobile, scrolling to `#video` tucked the eyebrow `"أحدث المرئيات"` behind the fixed navbar pill (`56px` top padding). | Increased mobile `.video-shell` top padding to `96px` (desktop `clamp(88px, 8.5vw, 116px)`). |
| 10 | **Tablet `768×1024` Overflow** | Medium | `documentElement.scrollWidth` measured `770px` at `768px` width (`2px` overflow from overhanging shelf/video layers). | Added `overflow-x: clip` to `.about`, `.library`, `.fatwas`, and `.audio-archive`, bringing `scrollWidth` to exact `768px` (`0px` overflow). |
| 11 | **Hero Typing Pace & Mobile Nav** | Low | Hero slogan typed slightly briskly (`58–82ms`); mobile drawer omitted `#digital-index` and `#contact`; footer year hardcoded to `2026`. | Calmed hero slogan to `102ms` + `36ms` word pause; added `#digital-index` & `#contact` to mobile drawer; made copyright year dynamic; added subtle faded Arabic wordmark to footer. |
| 12 | **SEO, Favicon, 404 & Docs** | Medium | Missing Open Graph/Twitter/JSON-LD metadata, SVG favicon, custom Arabic `/404`, `robots.txt`, `sitemap.xml`, and `.env.example`. | Added complete OG/Twitter/Schema.org JSON-LD (`WebSite` + `Person`), `public/favicon.svg`, `src/pages/404.tsx`, `public/robots.txt`, `public/sitemap.xml`, `.env.example`, and removed unused `src/components/video-shelf.tsx`. |

---

## 3. Section-by-Section Boundary & Scroll Transitions

1. **Hero (`#11100e`) → About (`#181612`):** Bottom hero gradient dissolves directly into `--surface-about` (`#181612`) with zero hard seam.
2. **About (`#181612`) → Library (`#11100e`):** `.about-exit-bridge` blends down into `--surface-library`, overlapped smoothly by Library's masked top fade.
3. **Library (`#11100e`) → Fatwas (`#f5f3ed`):** Multi-stop top veil (`.fatwas::before`) + scroll-scrubbed `.fatwas-page-veil` smoothly opens into Warm Milk as navbar flips to frosted milk glass.
4. **Fatwas (`#f5f3ed`) → Audio (`#100f0d`):** `.fatwas::after` descends directly into `--surface-audio` (`#100f0d`), met by Audio's scroll-driven clip-path polygon wipe.
5. **Audio (`#100f0d`) → Video (`#060605`):** Soft `120px` top vertical gradient bridges warm studio charcoal into cinema obsidian.
6. **Video (`#060605`) → Digital Index (`#eee9de`):** `.digital-index::before` transitions from `--surface-video` into tactile Warm Parchment as navbar switches to frosted milk glass.
7. **Digital Index (`#eee9de`) → Contact (`#0d0c0a`):** `.digital-index::after` dissolves Warm Parchment into Architectural Charcoal.
8. **Contact (`#0d0c0a`) → Footer (`#050504`):** Subtle hairline container top + smooth gradient darkening to obsidian with faded Arabic wordmark.

---

## 4. Verification Metrics (Before vs. After)

### Multi-Viewport Layout & Console Verification (After)

| Viewport | `scrollWidth` | Horizontal Overflow | `<h1>` Count | Console Errors |
| --- | --- | --- | --- | --- |
| `1440×900` (Desktop) | `1440px` | `false` (0px) | `1` | `0` |
| `1280×800` (Laptop) | `1280px` | `false` (0px) | `1` | `0` |
| `1024×768` (Small Desktop) | `1024px` | `false` (0px) | `1` | `0` |
| `768×1024` (Tablet) | `768px` (was `770px`) | `false` (0px) | `1` | `0` |
| `390×844` (Mobile) | `390px` | `false` (0px) | `1` | `0` |

### Surface Diversity Check (Computed Backgrounds)

| Section | Before | After |
| --- | --- | --- |
| `#hero` | `#11100e` | `#11100e` |
| `#about` | `rgb(17, 16, 14)` *(same as Hero)* | `rgb(24, 22, 18)` (`#181612`) |
| `#library` | `#11100e` | `#11100e` |
| `#fatwas` | `rgb(245, 243, 237)` | `rgb(245, 243, 237)` (`#f5f3ed` + warm lift) |
| `#audio` | `rgb(0, 0, 0)` *(flat black)* | `rgb(16, 15, 13)` (`#100f0d`) |
| `#video` | `rgb(0, 0, 0)` *(same as Audio)* | `rgb(6, 6, 5)` (`#060605`) |
| `#digital-index` | `rgb(245, 243, 237)` *(same as Fatwas)* | `rgb(238, 233, 222)` (`#eee9de`) |
| `#contact` | `rgb(0, 0, 0)` *(same as Audio/Video)* | `rgb(13, 12, 10)` (`#0d0c0a`) |
| `footer` | `rgb(0, 0, 0)` *(same as Contact)* | Gradient `#0d0c0a` → `#050504` |

### Functional & Automated Checks
- **Unit tests (`npx tsx --test src/lib/archive-logic.test.ts`):** `7 / 7` passed (Arabic normalization, Hero archive search, Fatwa search, Contact validation, honeypot detection, video duration formatting, scroll math).
- **Typecheck (`npm run typecheck`):** `0` errors.
- **Production build (`npm run build`):** Succeeded cleanly.
- **Interactive Browser Journeys:** Hero search returns real archive items with zero demo text; Video viewer opens cleanly with zero staging/env-var text; Contact form blocks invalid submits with inline Arabic errors and completes `POST /api/contact` (`HTTP 200`, reference ID issued); `/videos` renders 16 catalog entries with `0` errors; `/does-not-exist-check` renders custom Arabic RTL `/404`.

---

## 5. Visual Evidence Captures

- **Before captures:** `review/master-audit/before/` (`desktop-1440-{hero,about,library,fatwas,audio,video,digital-index,contact,footer}.png` and `mobile-390-{hero,fatwas,video,digital-index,contact}.png`).
- **After captures:** `review/master-audit/after/` (`desktop-1440-{hero,about,library,fatwas,audio,video,digital-index,contact,footer,videos-page,404}.png` and `mobile-390-{hero,fatwas,video,digital-index,contact,footer}.png`).
