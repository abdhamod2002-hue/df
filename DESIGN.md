---
version: "DESIGN.md (awesome-design-md format)"
name: Al-Sabouni Digital Archive
description: "The design language of the digital archive of Sheikh Muhammad Ali al-Sabouni — a warm-ink reading hall where milk 'reading rooms' rise as rounded panels, one antique gold marks the single action, and graded archival photographs carry the depth."
authority: "src/styles/tokens.css is the single source of truth. Values here mirror it; if they disagree, tokens.css wins and this file is corrected."
product: "PRODUCT.md"
history: "Previous version archived at ../_audit/report/DESIGN-before-rewrite.md"

colors:
  ink: "#11100e"            # --surface-base, page ground, text on paper
  surface-deep: "#0b0a09"   # cinema (video), footer
  surface-base: "#11100e"   # default dark ground
  surface-raised: "#181612" # panels, cards lifted from the ground
  paper: "#f2f1ed"          # milk reading room
  paper-warm: "#eee9de"     # parchment variant (Digital Index room)
  text-on-dark: "#f2f1ed"
  text-on-dark-soft: "rgb(242 241 237 / .88)"
  text-on-dark-muted: "rgb(242 241 237 / .72)"
  text-on-paper: "#11100e"
  text-on-paper-soft: "rgb(17 16 14 / .78)"
  text-on-paper-muted: "#5f5a50"
  accent: "#d2c26b"         # gold on dark — the one action colour
  accent-soft: "#e6d891"    # gold hover on dark
  accent-on-paper: "#7c6520"
  hairline-dark: "rgb(242 241 237 / .13)"
  hairline-dark-strong: "rgb(242 241 237 / .22)"
  hairline-paper: "rgb(17 16 14 / .11)"

typography:
  family: "Thmanyah Sans (self-hosted), fallback Arial, sans-serif — one family for everything"
  display:   { fontSize: "clamp(48px, 5.4vw, 84px)", fontWeight: 600, lineHeight: 1.15, use: "Hero h1 only" }
  h2:        { fontSize: "clamp(38px, 4.4vw, 68px)", mobile: "clamp(34px, 9.4vw, 46px)", fontWeight: 600, lineHeight: 1.25, use: "every section title" }
  xl:        { fontSize: "clamp(22px, 2.2vw, 32px)", fontWeight: 600, lineHeight: 1.25, use: "card, book, fatwa, dialog titles" }
  lg:        { fontSize: "clamp(18px, 1.35vw, 21px)", fontWeight: 400, lineHeight: 1.8, use: "lead paragraphs" }
  base:      { fontSize: "17px", mobile: "16px", fontWeight: 400, lineHeight: 1.8, use: "body, long Arabic prose" }
  sm:        { fontSize: "15px", fontWeight: 500, lineHeight: 1.5, use: "nav, labels, chips, buttons" }
  xs:        { fontSize: "13px", fontWeight: 400, lineHeight: 1.5, use: "meta, credits, citations" }
  letterSpacing: 0

rounded:
  none: 0          # full-bleed sections
  xs: 6px          # tiny marks, book corners
  sm: 10px         # buttons, inputs, chips
  md: 16px         # cards, media frames
  lg: 24px         # reading-room panels, dialogs
  pill: 999px      # filters, floating nav

spacing:
  section-pad: "clamp(88px, 9vw, 152px)"     # mobile 72px — between every section
  section-pad-tight: "clamp(64px, 6vw, 104px)" # mobile 56px — inside reading rooms
  shell: "min(90%, 1460px)"
  shell-reading: "min(calc(100% - 48px), 1040px)"
  ladder: [4, 8, 12, 16, 24, 32, 48, 64, 96]

elevation:
  shadow-sm: "0 2px 6px -2px rgb(0 0 0 / .35)"
  shadow-md: "0 14px 32px -14px rgb(0 0 0 / .55)"
  shadow-lg: "0 32px 64px -24px rgb(0 0 0 / .6)"

motion:
  ease-out: "cubic-bezier(0.16, 1, 0.3, 1)"
  ease-in-out: "cubic-bezier(0.65, 0, 0.35, 1)"
  instant: 120ms   # press
  fast: 240ms      # hover, focus, toggles
  medium: 400ms    # overlays, panels
  slow: 720ms      # the one authored entrance

components:
  button-primary:   { background: "{colors.accent}", text: "{colors.ink}", rounded: "{rounded.sm}", height: 48px, hover: "{colors.accent-soft}" }
  button-secondary: { background: transparent, text: "{colors.text-on-dark}", border: "1px {colors.hairline-dark-strong}", rounded: "{rounded.sm}", height: 48px }
  search-field:     { background: "{colors.surface-raised}", rounded: "{rounded.sm}", height: 56px, focus: "2px ring {colors.accent}" }
  card:             { background: "{colors.surface-raised}", rounded: "{rounded.md}", border: "1px {colors.hairline-dark}", shadow: none }
  reading-room:     { background: "{colors.paper}", rounded: "{rounded.lg}", padding: "{spacing.section-pad-tight}", width: "{spacing.shell}" }
  chip-filter:      { rounded: "{rounded.pill}", height: 40px, typography: "{typography.sm}" }
  nav-floating:     { rounded: "{rounded.pill}", height: 64px, width: "min(92%, 1140px)", backdrop: "blur(16px)", note: "the ONLY backdrop-filter on the page" }
---

# Al-Sabouni Digital Archive — Design System

## Overview

The archive reads like a **quiet reading hall at night**. The ground is warm ink (`{colors.surface-base}`), not pure black. The Sheikh's portrait and the mosque hero open the page. Where the visitor has to *read*, the Fatwas and the Digital Index, a **milk reading room** (`{colors.paper}`) rises as one rounded panel over the dark ground, and the ground continues beneath it. The page never cuts from site to site; it stays one hall with lit tables in it, and it ends dark, as it began.

Identity comes from restraint:
- one Arabic typeface;
- one gold, used only for the action that matters;
- photographs graded to one tonal key so each image hands off to the next.

It should feel classic enough for a scholar of his stature, and never decorative, never "AI-generated".

**Key characteristics**
- Two surface worlds only: **ink** (identity) and **milk** (reading). The colour change *is* the divider; there are no lines, glows or blurred gradient bridges between sections.
- Gold `{colors.accent}` is scarce. It goes on:
  - the primary search or submit action;
  - «الصابوني» in the hero;
  - the active-nav dot;
  - play controls.

  Nothing else.
- Depth comes from surface steps (`deep → base → raised`), not shadows. Shadows exist only on the 3D books and the portrait.
- Every photograph uses the shared grade (black → `#11100e`, white → milk). See *Photography Geometry*.
- Space is the silence between sections: one `{spacing.section-pad}` for all of them.
- One authored scroll moment per page; everything else appears calmly and briefly.

## Colors

### Surface
| Token | Hex | Use |
|---|---|---|
| `surface-deep` | #0b0a09 | Video cinema, footer: the deepest, last surfaces |
| `surface-base` | #11100e | Default ground: Hero, About, Library, Audio, Contact |
| `surface-raised` | #181612 | Cards, players, dialogs, search field on dark |
| `paper` | #f2f1ed | Fatwas reading room |
| `paper-warm` | #eee9de | Digital Index reading room |

### Text
- Text on dark comes in three steps only: `text-on-dark`, `-soft` and `-muted`. Text is milk, never pure `#fff`.
- Text on paper: ink, ink at 78%, and `#5f5a50` (≥ 5:1 contrast).

### Accent
- `accent` #d2c26b on dark, `accent-soft` on hover.
- `accent-on-paper` #7c6520 on milk; raw gold fails contrast there.

### Hairlines
- Use `hairline-dark` / `hairline-paper` for list rules and card outlines.
- Never use a hairline *between sections*.

### Page cadence (fixed)
| # | Section | Surface | Shape |
|---|---|---|---|
| 1 | Hero | base + mosque photograph | full-bleed |
| 2 | About | base | full-bleed |
| 3 | Library | base | full-bleed |
| 4 | Fatwas | **paper reading room** on base | rounded `lg` panel, inset to `shell` |
| 5 | Audio | base | full-bleed |
| 6 | Video | deep | full-bleed |
| 7 | Digital Index | **paper-warm reading room** on deep | rounded `lg` panel, one screen tall |
| 8 | Contact | base under the graded Kaaba plate | full-bleed |
| 9 | Footer | deep | full-bleed, dense |

Adjacent dark sections may share a surface. The rhythm comes from the reading rooms, not from alternating every section.

## Typography

### Font family
Thmanyah Sans, for display, body and UI alike. There is no second family and no Latin display face.

### Hierarchy
| Role | Token | Size | Weight / leading |
|---|---|---|---|
| Hero title | `--text-display` | 48–84px | 600 / 1.15 (masked lines 1.5) |
| Section title | `--text-h2` | 38–68px (mobile 34–46) | 600 / 1.25 |
| Item title | `--text-xl` | 22–32px | 600 / 1.25 |
| Lead | `--text-lg` | 18–21px | 400 / 1.8 |
| Body | `--text-base` | 17px (mobile 16) | 400 / 1.8 |
| UI | `--text-sm` | 15px | 500 / 1.5 |
| Meta | `--text-xs` | 13px | 400 / 1.5 |

### Principles
- Use exactly one size per role, site-wide. A section never sets its own h2 size.
- `letter-spacing: 0` on all Arabic text, and no uppercase transforms.
- Heading leading stays at 1.25 or more so the dots and harakat never clip.
- Keep the reading measure at 60–75 characters: long prose sits inside `{spacing.shell-reading}`.
- Numbers, durations and Latin credits use `tabular-nums` inside `<bdi dir="ltr">`.
- No eyebrows or kickers above headings, and no section numbers (01/02/03). The heading stands alone.

## Layout

### Spacing system
- Use the 4/8 ladder: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Between sections, always `{spacing.section-pad}`. Inside reading rooms, `{spacing.section-pad-tight}`.
- Leave 48–64px of air above every section title.

### Grid & container
- Wide sections sit in `{spacing.shell}`; reading sits in `{spacing.shell-reading}`.
- Mobile gutters are 16px.
- Logical properties only (`margin-inline`, `inset-inline-start`), so RTL is native.

### Whitespace philosophy
Darkness is the whitespace. Sections breathe through one generous, identical gap, never through decoration. A section that feels empty gets *less* chrome and *more* space, not a gradient.

## Elevation & Depth

| Level | How |
|---|---|
| Ground | `surface-base` |
| Lifted | `surface-raised` plus a `hairline-dark` outline, with no shadow |
| Reading room | `paper` panel, rounded `lg`, with no shadow; the contrast is the elevation |
| Object | `shadow-md` / `shadow-lg`, only on 3D books and the portrait cut-out |
| Overlay | dialog on `surface-raised`, scrim `rgb(0 0 0 / .6)` |

Banned:
- glow halos;
- coloured shadows;
- glass used as decoration;
- more than one `backdrop-filter` (the floating nav).

## Shapes

### Border-radius scale
- Full-bleed sections: `0`.
- Reading-room panels and dialogs: `lg` 24px.
- Cards and media frames: `md` 16px.
- Buttons, inputs and chips: `sm` 10px.
- Filters and the floating nav: `pill`.
- Never mix two radii on the same kind of element.

### Photography geometry
- **One grade for every photograph.** Process originals into `public/images/graded/` (ffmpeg curves: black → #11100e, white → milk; warm the temperature for cool sources). Never edit originals.
- The mosque hero is the exception: it stays as the owner approved it.
- Photographs are full-bleed or framed at `md` radius. They are never circles, never tilted, never given borders.
- Type may sit directly on a graded photograph when the grade leaves a calm area. Otherwise use a single-direction scrim from `surface-base`, never a radial glow.
- Any new image (books, audio covers, video thumbnails) passes the same grade before it ships.

## Components

### Buttons
- `button-primary` (gold) appears once per section at most: search, submit, play.
- `button-secondary` is the ghost with a strong hairline.
- Hover changes colour or background only, over `{motion.fast}`. Press is `scale(.97)` over `{motion.instant}`. No lift, no glow.

### Search (primary task)
- The hero question field (`search-field`, `role="combobox"`) must be reachable from the first screen on every viewport.
- Results show the Sheikh's verbatim text with its citation (book, volume, page).

### Cards & containers
- `card` sits on `surface-raised` at `md` radius.
- On hover only the image inside moves (scale 1.03, `{motion.medium}`); the frame stays put.

### Reading room
The signature component: a `paper` panel at `lg` radius, width `shell`, internal padding `section-pad-tight`, floating over the dark ground. The ground colour continues around it, which is what removes the "hard cut" between sections.

### Navigation
- Over the hero the nav is transparent.
- Once the hero scrolls away it becomes `nav-floating`: a pill, `surface-raised` at 72%, blur 16px.
- Over a reading room it switches polarity to a paper fill with ink links and the logo darkened via filter.
- The active link is marked with a gold dot.

### Dialogs
Native `<dialog>` elements (BookDetail, FatwaReader, VideoViewer, BiographySheet, ArchiveSearchDialog):
- `surface-raised` at `lg` radius;
- focus trapped and restored on close;
- open over `{motion.medium}`.

## Scroll & Section Transitions

These are the only four scroll patterns allowed. Each has one home:

1. **Header change after the hero.** The nav goes from transparent to the floating pill once the hero leaves.
2. **Sticky list with swapping media** (`scroll-item` / `scroll-media`). This is how the Digital Index fits one screen:
   - The list sits on one side.
   - The active row is full ink with its paragraph open; the others dim to about 35%.
   - The image beside it cross-fades.
   - On mobile it becomes a plain list with inline images.
3. **Statement reveal.** This is the **one authored moment**: the Sheikh's biography line in About lights up line by line as it scrolls through the viewport (GSAP ScrollTrigger scrub, `ease-out`). It appears nowhere else.
4. **Sticky filter track.** On mobile the Fatwa and Library filters pin under the nav and scroll horizontally instead of wrapping.

Everything else uses a calm entrance: opacity 0→1 and translateY 12px→0 over `{motion.slow}`, once, with no stagger cascades longer than 3 items.

Rules:
- Section boundaries are colour changes or reading-room edges, never gradient bridges or lines.
- Lenis smooth scroll runs on fine pointers only. It is off on touch and under `prefers-reduced-motion`.
- Animate compositor-only properties (`transform`, `opacity`, `clip-path`).
- Reduced motion shows final states instantly.
- No parallax on text. Photographs may move at most 6% of their height.

## Do's and Don'ts

### Do
- Take every value from `tokens.css`.
- Let the reading rooms carry the page rhythm.
- Keep gold rare, so that it signals "act here".
- Grade every photograph before use.
- Put the citation beside every quoted answer.
- Leave the same space between all sections.
- End the page dark, as it began.

### Don't
Typography and copy:
- Eyebrows, kickers, or numbered section labels.
- Letter-spacing or uppercase on Arabic.
- A typewriter effect on text that matters for LCP (the old hero slogan cost 6s).
- Fabricated statistics, testimonials or contact details.

Colour, depth and boundaries:
- Glow halos, glass decoration, or more than one backdrop blur.
- Gradient bridges or hairlines between sections.
- Pure `#000` grounds or pure `#fff` text.

Motion:
- The same fade-up on every section.
- Hover that lifts whole cards or adds shadows.

Images:
- Ungraded stock images, or cool and neutral photographs beside warm ones.

## Responsive Behavior

| Breakpoint | Changes |
|---|---|
| ≥1440 | Full shell; reading rooms inset with visible dark margins |
| 1024–1439 | Same composition; Index list and media at 5/7 columns |
| 768–1023 | Reading rooms go to 94% width at `md` radius; Index media stacks under its list |
| <768 | Hero shows portrait above the question (never hidden); `section-pad` 72px; reading rooms are full width at `md` radius; filters become a sticky horizontal track; Lenis off |

- Touch targets are at least 44×44px.
- Body never goes below 16px.
- The hero search stays above the fold at 360px.

## Accessibility & Production Rules
- WCAG 2.2 AA:
  - one `<h1>`;
  - landmarks (`header`, `main`, `section[aria-labelledby]`, `footer`);
  - a skip link;
  - visible `:focus-visible` rings in `accent` (or `accent-on-paper` on milk).
- Decorative SVGs are `aria-hidden`. Screen-reader-only text uses `.sr-only`.
- No demo, placeholder or environment strings in the UI.
- Hero search runs over `normalizeArabic` (`src/lib/arabic-search.ts`).
- Videos hydrate from `/api/videos` when configured and otherwise fall back silently to the curated catalogue.
- Contact posts to `/api/contact`, with a honeypot and a rate limit.

## Agent Prompt Guide

Before you change any UI:
1. Read `PRODUCT.md`, this file, then `src/styles/tokens.css`.
2. Use only tokens. If a value you need is missing, add it to `tokens.css` first, then document it here.
3. Check every change against *Do's and Don'ts* and *Scroll & Section Transitions*. A fifth scroll pattern or a second authored moment needs the owner's approval.
4. Verify with `_audit/measure.mjs` (seams, radii and type inventory, hover, CLS) and `_audit/a11y-perf.mjs` (axe and Lighthouse) at 1440, 768 and 390.

Quick prompts:
- *"Add a section"* → `surface-base`, full-bleed, `section-pad`, h2 at `--text-h2`, no eyebrow, calm entrance.
- *"Add a reading area"* → `reading-room` component, `paper`, `lg` radius, inset to `shell`.
- *"Add an image"* → grade it into `public/images/graded/`, frame at `md` radius or full-bleed.

## Known Gaps (2026-12)
- The Phase B–D work in `_audit/04-REMEDIATION-PLAN.md` is not landed yet:
  - the reading-room panels;
  - the one-screen Index;
  - removing eyebrows and numbers;
  - the statement reveal;
  - cutting backdrop-filters down to one;
  - the mobile hero portrait.
- The 768px contact→footer seam currently reads as a hard cut (ΔRGB 207).
- The full corpus database for verbatim search is undecided (see `PRODUCT.md`).
