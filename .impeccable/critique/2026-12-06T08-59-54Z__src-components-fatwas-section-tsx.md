---
target: "Fatwas section (#fatwas)"
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:B:\\alasbo1\\src\\components\\fatwas-section.tsx"
target_fingerprint: "sha256:0e2e585ce55d4437ff0b38e797961d21fa3905853eb10e4aa80d82cd85c2e1b2"
target_path: "B:\\alasbo1\\src\\components\\fatwas-section.tsx"
timestamp: 2026-12-06T08-59-54Z
slug: src-components-fatwas-section-tsx
---
# Critique — Fatwas (`#fatwas` / `src/components/fatwas-section.tsx`)

Method: dual-agent (A: 9162ca9c-aeaa-4d2e-b1b4-3e0234acc8cf · B: e1b91a07-9062-4625-87e3-b648a4a36369)

Browser overlays: SKIPPED (session constraint: no long browser automation). Visual fallback: committed `review/` PNGs. Note: those PNGs are **stale** vs current TSX/CSS (experimental list vs documented card grid).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|------:|-----------|
| 1 | Visibility of System Status | 3 | `الكل` uses `aria-pressed` for both `featured` and `all` |
| 2 | Match System / Real World | 3 | Nav «فتاوى» vs H2 «ابحث في كتب الشيخ» |
| 3 | User Control and Freedom | 3 | Esc/clear/dialog OK; open animation busy-lock |
| 4 | Consistency and Standards | 2 | Review goldens stale; card grid vs archival list register |
| 5 | Error Prevention | 3 | Strong empty/voice fallbacks; live search can empty mid-type |
| 6 | Recognition Rather Than Recall | 3 | Topics/examples/highlights; relatedness mostly same-book |
| 7 | Flexibility and Efficiency | 3 | Type/voice/topic/deeplink; limited power shortcuts |
| 8 | Aesthetic and Minimalist Design | 2 | Milk room calm; Operate chrome densifies first fold |
| 9 | Error Recovery | 3 | Constructive empty state + real answers in code |
| 10 | Help and Documentation | 2 | Lead documents sources; little first-run “what is a جواب” cue |
| **Total** | | **27/40** | **Good (address weak dimensions)** |

## Design Specificity Verdict

**LLM assessment:** Authored for Al-Sabouni. Warm-milk folio over the dark archive stretch, Markazi + IBM Plex Arabic, `--gold-deep` on light ground, book-citation metaphor, and RTL scholarly voice are not category-interchangeable fatwa-SaaS chrome. Weak spots are Operate density and «فتاوى» vs «كتب» naming tension — not missing brand DNA.

**Deterministic scan:** `impeccable detect --json` on `fatwas-section.tsx`, `fatwa-reader.tsx`, `fatwa-quran.tsx`, `fatwa-voice.ts` — exit 0, **0 findings**. Detector and design review agree there is no mechanical slop flag in markup; issues are UX/IA/density.

**Visual overlays:** None injected. Fallback: `review/archive-refinement/fatwas-*.png`, `review/fatwas-audio/fatwa-reader.png` (layout/copy stale; atmosphere/boundary still useful).

## Overall Impression

The Fatwas reading room is the page’s luminous jurisprudence break — and it earns that role. The biggest opportunity is calming Operate chrome and aligning arrival language (فتاوى) with the book-sourced answer model, without redesigning the milk folio.

## What's Working

1. **Surface authorship** — `#f5f3ed` milk sheet + library→fatwas curve matches DESIGN.md §2.
2. **Search craft** — combobox, Arabic normalize/highlight, skeletons, voice status, empty recovery.
3. **Reader as archival instrument (code)** — documented جواب + citation DL + native `<dialog>` + source CTA; corpus entries carry real answers (stale PNGs’ empty reader are not current code).

## Priority Issues

### [P1] Operate chrome overload on a Read surface
- **Why:** 5 example chips + 6 topic chips (`الكل` + 5 أبواب) force parallel decisions before reading.
- **Fix:** Cap examples at 3; collapse topics to ≤4 with “المزيد”, or defer topics until search focus.
- **Suggested command:** `/impeccable distill Fatwas search tools`

### [P1] Naming split: فتاوى vs كتب الشيخ
- **Why:** Nav/footer say فتاوى; H2 is «ابحث في كتب الشيخ» — seekers unsure if this is rulings, tafsir excerpts, or the Library.
- **Fix:** Keep book-sourced truth in the lead; align H2/kicker with masʾala → جواب *from* the Sheikh’s books.
- **Suggested command:** `/impeccable clarify Fatwas hero copy`

### [P2] Card grid + hover lift vs archival register
- **Why:** 2-col `.fatwa-cards` + `translate3d(0,-4px,0)` hover reads more product-card than mushaf desk.
- **Fix:** Prefer single-column ledger on desktop (or cards for touch only); drop Y-lift.
- **Suggested command:** `/impeccable layout Fatwas results list`

### [P2] Topic/example chips under 44×44 + false `الكل` pressed
- **Why:** `.fatwa-topic-chip` / `.fatwa-example-chip` `min-height: 40px`; `الكل` pressed in featured mode misreports filter state.
- **Fix:** Raise to 44px; `aria-pressed` only when `mode === 'all'`.
- **Suggested command:** `/impeccable polish Fatwas chips a11y`

### [P3] Stale review goldens / thin corpus promise
- **Why:** PNGs still show experimental list & empty reader; code has 5 real entries — “جميع الفتاوى” promises more archive than shipped.
- **Fix:** Refresh `review/` captures; be honest about corpus size in UI chrome.
- **Suggested command:** `/impeccable harden Fatwas evidence refresh`

## Persona Red Flags

**Jordan (first-timer):** H2 «كتب الشيخ» vs nav «الفتاوى» muddies the job; 5+6 chips before results feels like a dashboard.

**Alex (power user):** Busy-lock during reader open; related-by-book not by issue; thin «all» set.

**Scholar / archive seeker:** Needs citation integrity — **current code delivers**; same-book related + naming still undercut jurisprudential browse intent. Treat empty-reader PNGs as historical only.

## Minor Observations

- Leading search icon + gold submit duplicate affordance; mobile hides submit label.
- Featured = `slice(0, 4)` of 5 entries — arbitrary omission.
- Reader initial focus on close control (correct trap; reading order starts at chrome).
- Detector-clean; Partial/Unverified from PNGs: tight pills, muted contrast suspicion (needs live measure).

## Questions to Consider

- Should this section own **masʾala → جواب → صفحة** harder, and stop competing with the Scientific Library?
- Would a single calm register serve Read better than a 2-col card deck?
- Does voice earn a permanent seat in the primary bar?
- When the corpus is five entries, what should “جميع الفتاوى” promise?
