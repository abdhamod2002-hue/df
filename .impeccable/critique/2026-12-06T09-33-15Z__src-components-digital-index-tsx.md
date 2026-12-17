---
target: Digital Index / الفهرس الرقمي
total_score: 28
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:B:\\alasbo1\\src\\components\\digital-index.tsx"
target_fingerprint: "sha256:c22db39781ae7955899e0203497f4a13bb9276af47967544a499f819518d8802"
target_path: "B:\\alasbo1\\src\\components\\digital-index.tsx"
timestamp: 2026-12-06T09-33-15Z
slug: src-components-digital-index-tsx
closed: true
---
# Critique — Digital Index (`#digital-index` / الفهرس الرقمي · دليل التصفّح السريع)

Method: dual-agent (A: 198aa285-ff55-4a4e-8452-399a0fc04759 · B: 32a2cde4-6987-48fc-8ee3-fa113e2368b7)

Target: `src/components/digital-index.tsx`  
Browser overlays: SKIPPED. Fallback: none — `review/` has no index/parchment captures.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|------:|-----------|
| 1 | Visibility of System Status | 3 | Active rail merges scroll location + hover preview |
| 2 | Match System / Real World | 4 | Parchment TOC metaphor + Arabic labels |
| 3 | User Control and Freedom | 3 | Hash exits; no trapped state |
| 4 | Consistency and Standards | 3 | Tokens/RTL strong; Fatwa SVG vs photo thumbs |
| 5 | Error Prevention | 2 | Broken images fail silent (`hidden`) |
| 6 | Recognition Rather Than Recall | 3 | Labels visible; stage/strips aria-hidden |
| 7 | Flexibility and Efficiency | 2 | No digit jump/typeahead; hover preview desktop-only |
| 8 | Aesthetic and Minimalist Design | 3 | Desktop focused; mobile wall of strips |
| 9 | Error Recovery | 2 | Almost no recoverable error surface |
| 10 | Help and Documentation | 3 | Eyebrow enough for Operate TOC |
| **Total** | | **28/40** | **Good** |

## Design Specificity Verdict

**LLM:** Authored Al-Sabouni parchment gallery (`#eee9de`) — inset plate over video→contact bridge, Eastern Arabic ledger numerals, Markazi titles, `.on-index` light nav. Not a generic SaaS TOC. Risk: lookbook scrub stage if preview media stays uneven.

**Detector:** `detect --json digital-index.tsx` → **0 findings**, exit 0.

**Overlays:** None. No review PNGs for this surface.

## Overall Impression

The right emotional hinge after cinema: orientation and relief. Biggest opportunity — make the map scannable on mobile and honest about what comes next (Contact), without turning parchment into cards.

## What's Working

1. Surface cadence: inset parchment + bridge matches DESIGN.md §2.
2. Operate-native IA: numbered RTL ledger + shortLabel + «انتقل».
3. Motion discipline: enter scrub, stagger, reduced-motion kill-switches.

## Priority Issues

### [P1] Five equal destinations, no chunks
- **Why:** ≤4 working-memory rule fails after dark media stretch.
- **Fix:** Group معرفة/مكتوب vs وسائط, or elevate one “next” destination.
- **Suggested command:** `/impeccable distill Digital Index`

### [P1] Mobile = wall of strips
- **Why:** All five 2:1 images compete with titles.
- **Fix:** Active-row strip only (or shared sticky preview); text-first inactive rows.
- **Suggested command:** `/impeccable adapt Digital Index`

### [P2] Active merges scroll location, hover, and focus
- **Why:** Status vs preview ambiguity.
- **Fix:** Split preview styling from scroll-selected state.
- **Suggested command:** `/impeccable clarify Digital Index states`

### [P2] Contact missing from the map
- **Why:** Journey lands on Contact next; TOC stops at `#video`.
- **Fix:** Add «تواصل» row or quiet end-cap link.
- **Suggested command:** `/impeccable clarify Digital Index IA`

### [P2] Preview media integrity
- **Why:** Fatwa `needsOwnerImage` SVG; unused `imageAlt`.
- **Fix:** Real Fatwa still; keep decorative alts only where intentional.
- **Suggested command:** `/impeccable polish Digital Index assets`

## Persona Red Flags

- **Casey (mobile):** Tall list + five strips; «انتقل» hidden — abandon before Contact.
- **Jordan (first-timer):** May not read it as a jump map; Contact invisible.
- **Sam (keyboard/SR):** Focus rings OK; scroll-active not announced; inactive title opacity Unverified.

## Minor Observations

- Tablet arrow-only affordance; index jumps section roots only (not deep topics).
- Outer bridge + `::before` plate is correct — don’t full-bleed milk.

## Questions to Consider

- If this is a map, why omit Contact?
- Is the Fatwa SVG admitting the gallery isn’t media-ready?
- On mobile, TOC or accidental media reel?
- Should معرفة vs وسائط grouping feel more scholarly than five equal labels?
