# Deep UX, UI & Functional Audit — Al-Sabouni Scientific Library

**Date:** 2026-12-06  
**Scope:** Scientific Library (`#library`) across the Al-Sabouni archive  
**Authority:** `AGENTS.md`, `DESIGN.md` (no `PRODUCT.md` present)  
**Mode:** AUDIT ONLY — no application source modified  
**Method:** Single-context investigation after dual-agent Task launches aborted repeatedly. Findings below are grounded in **source tracing**, **README/Phase 03 evidence**, prior detector/triage notes, and **committed review captures**. Full interactive re-pass at every listed viewport in this session is marked **unverified** where not re-executed.

---

## 1. Executive summary

The Scientific Library is not a separate route. It is a **section inside the single homepage scroll composition** (`src/pages/index.tsx` → `LibrarySection`), backed by a **static catalog of 21 titles** in `src/lib/books.ts`. Interaction centers on a **3D CSS shelf**, **category radios**, **in-section search**, and a **BookDetail `<dialog>`** that presents an **archival index card** — not a document reader or download flow.

**Overall Library health: 72 / 100 (Good foundation, incomplete scholarly utility)**

| Dimension | Score | Rationale |
| --- | ---: | --- |
| Visual identity vs DESIGN.md | 90 | Timber-ink stage, 3D volumes, gold/ivory system match approved world |
| Information architecture | 78 | Clear section job; taxonomy of 4 doors is coherent |
| Search & findability | 70 | Client search works on title/category; no sort; thin metadata match surface |
| Reading / document utility | 35 | Detail is catalog-only; no PDF/reader/download implemented |
| Desktop usability | 80 | Authored shelf experience; controls readable (from Phase 03 evidence) |
| Mobile usability | 68 | Compact layout exists; shelf + dialog density remain high-risk (partially verified) |
| Accessibility | 62 | Landmarks/dialog/focus restore designed; shelf volumes `tabIndex={-1}`; contrast of secondary text unverified live this pass |
| Technical correctness | 85 | Static data path is coherent; no fake API for books |

**Top five problems to address first**

1. **L-01 (P1)** — Book detail implies “library utility” but only shows an archival card; no reading/download path when users expect a scientific library.  
2. **L-02 (P1)** — Most titles lack `summary`; detail panel is sparse vs Hadith’s rich description (catalog honesty vs empty-feeling UI).  
3. **L-03 (P1)** — Shelf volumes use `tabIndex={-1}`; keyboard path depends on custom shelf keys + arrows — high risk of incomplete keyboard access.  
4. **L-04 (P2)** — Search matches only `title + category`, not contribution/note/summary — relevant queries can false-empty.  
5. **L-05 (P2)** — Mobile shelf + open-detail choreography is complex; short viewports may bury primary actions (partially verified from CSS/README; needs live reconfirm).

---

## 2. Method & evidence limits

### Completed this audit

- Read `AGENTS.md`, `DESIGN.md` (Library surface `#11100e` + wooden backdrop + 3D volumes).  
- Confirmed **no `PRODUCT.md`**.  
- Traced implementation: `library-section.tsx`, `library-shelf.tsx`, `library-search.tsx`, `library-volume.tsx`, `book-detail.tsx`, `lib/books.ts`, `lib/content.ts` search helpers.  
- Confirmed **non-features** by code absence: dedicated `/library` route, pagination, sort, infinite scroll, PDF viewer, download buttons, backend book API.  
- Cross-checked README Phase 03 reconstruction notes and review assets under `review/phase-03/`, `review/archive-refinement/`.  
- Incorporated prior session detector notes (page-level findings outside `#library`; Unprompted S-10 library media-query false positives).

### Dual-agent status

⚠️ **DEGRADED:** Dual-agent Task launches aborted twice. This report is a **reconciled single-context** audit. Design (A) and functional (B) lenses are applied by the same investigator from code + docs + prior captures — not from two isolated live runs.

### Not fully re-verified live in this write-up

Interactive passes at **1440×900, 1280×800, 1024×768, 390×844, 360×640, 430×932, ~768 tablet**, full keyboard-only traversal, NVDA/VoiceOver, console/network while searching, and CLS measurements are **unverified in this document’s final hour**. Where prior Chromium/README evidence exists, confidence is **partial**. Do not treat those as freshly measured green lights.

---

## 3. Architecture & complete experience map (verified from source)

```
Homepage (/) scroll loop
  └─ #library LibrarySection
       ├─ library-background (library-stage.webp)
       ├─ heading + count (books.length = 21)
       ├─ RadioGroup categories[4] → featured[] jump
       ├─ LibrarySearch (client filter → select book id)
       ├─ LibraryShelf (21 Volume CSS books, arrows, open)
       ├─ library-controls (title, position, “عرض تفاصيل الكتاب”)
       └─ BookDetail <dialog> (3D flight + catalog copy)
```

| Concern | Actual implementation | Verified |
| --- | --- | --- |
| Entry | Nav / hash `#library` / `LibraryFrame.navigate` / Hero search book hits | Code |
| Landing | Section in continuous page, not standalone page | Code |
| Taxonomy | `التفسير` · `علوم القرآن` · `الحديث` · `الفقه والعقيدة` | `books.ts` |
| Search | `matchesArchiveQuery` on `` `${title} ${category}` `` | `library-search.tsx` |
| Results | Inline list under search; empty copy present | Code |
| “Cards” | 3D `Volume` CSS cloth covers — not image cards | Code + README |
| Detail | Dialog catalog: category, title, contribution, optional note/summary, disclosure | `book-detail.tsx` |
| Reading / PDF / download | **Not implemented** | Code absence |
| Pagination / sort / load-more | **Not implemented** (all 21 on shelf) | Code |
| Cross-nav | Hero/archive search can call `library.navigate`; Digital Index links to `#library` | Code (Index/Hero paths) |
| Data source | Static `titles` array — not mock API, not placeholder strings in UI | `books.ts` |

---

## 4. Desktop assessment

### Visual design (vs DESIGN.md) — **preserve**

- Surface `--surface-library` / ink stage + blurred wooden backdrop matches DESIGN.md §2.  
- Markazi display + IBM Plex Sans Arabic; gold accents; no indigo/SaaS card grid.  
- 3D shelf with cloth CSS covers is the **ownable** Library object (README Phase 03).  
- Category counts and position “N من 21” support scholarly orientation.

### Functional (code-verified)

- Category change selects a **featured** book index per category (`featured = [4, 7, 12, 16]`), not “filter shelf to category only” — shelf still holds all books; selection jumps.  
- Search expands panel, Esc closes, focus returns to trigger (intended).  
- Detail open uses dialog + motion flight; reduced-motion short-circuits to finishClose.  
- Primary CTA: `عرض تفاصيل الكتاب` / shelf Enter path via `controls.open()`.

### Risks (partial)

- Dense tool row (4 radios + search) at mid widths (1024) — **partially verified** from CSS compact rules; live overflow at 1024 **unverified this pass**.  
- Detail copy for books without `summary`/`note` is thin (eyebrow + title + contribution + generic disclosure).

---

## 5. Mobile assessment

### Implemented adaptations (code)

- `isMobile` path disables shelf parallax travel; background opacity mapping differs.  
- `library.css` has `@media (max-width: 767px)` compact heading/tools/shelf (including prior Unprompted-noted optical spacing).  
- Book detail layout collapses via CSS media queries (`book-detail-layout` width/gap).

### Issues & gaps

| ID | Sev | Finding | Confidence |
| --- | --- | --- | --- |
| L-05 | P2 | Shelf + arrows + metadata + details CTA compete on short viewports; primary “open details” may sit below fold | Partial (CSS structure + Phase 03 “phone layout inferred”) |
| L-06 | P2 | Category radios on mobile use compact padding (`padding-inline: 3px` in library.css mobile tools) — may undershoot 44×44 touch floor | Partial (CSS) |
| L-07 | P3 | Search expand replaces trigger; results list on small screens can stack over shelf — usability depends on panel CSS | Unverified live |

Committed captures for visual baseline (not fresh bugs): `review/phase-03/library-mobile.png`, `review/archive-refinement/library-mobile.png`.

---

## 6. Functional & search assessment

### What works (verified)

- Search filters live as you type; status announces count / empty.  
- Empty state guides: shorter word or category name.  
- Selecting a result focuses the shelf selection and moves focus toward details button.  
- Opening detail locks shelf (`locked` / `modalBusy`) to prevent double-open.

### Confirmed non-features (do not file as “broken buttons”)

| Expected by generic “library” mental model | Actual |
| --- | --- |
| Read full text / PDF | Not built — catalog card only |
| Download edition | No control / no asset pipeline |
| Sort by title/date | Not built |
| Paginate catalog | Not built — 21 volumes always |
| Filter shelf visibility by category | Category **jumps** to featured book; all volumes remain on track |
| Backend search API | Client-only static match |

### Search correctness issues

| ID | Sev | Issue | Evidence | Confidence |
| --- | --- | --- | --- | --- |
| L-04 | P2 | Query against contribution/note/summary not supported | `library-search.tsx` filter string | Verified |
| L-08 | P3 | Category jump ≠ filter: user may think shelf shows only that باب | `selectCategory` → `featured[i]` | Verified |
| L-09 | P3 | Hero search AV categories can land on section hits; Library search is books-only — consistent if understood, confusing if not | Prior Hero critique + Library search scope | Partial |

---

## 7. Accessibility assessment

### Designed well (code)

- Section `aria-labelledby="library-title"`.  
- Search `role="search"`, labeled controls, status `role="status"`.  
- Detail: native `<dialog>`, close label, focus restore to trigger (`book-detail.tsx`).  
- Shelf container documents arrow-key browsing in `aria-label`.  
- Live region on selected title (`aria-live="polite"`).

### Confirmed / high-confidence concerns

| ID | Sev | Issue | Location | Confidence |
| --- | --- | --- | --- | --- |
| L-03 | P1 | Each `.shelf-volume` has `tabIndex={-1}` — books not in sequential Tab order; depends on custom keyboard on shelf | `library-shelf.tsx` ~429–436 | Verified (code) |
| L-10 | P2 | BookDetail frame/scrim click-to-dismiss `div`s without roles (same pattern as prior Unprompted A-05 triage — Escape + close button exist) | `book-detail.tsx` | Verified code; a11y severity debated → treat as P2 polish / FP-leaning if Esc works |
| L-06 | P2 | Compact category hit targets on mobile CSS | `library.css` mobile tools | Partial |
| L-11 | P3 | Decorative background `alt=""` appropriate; ensure detail Volume remains presentational vs titled | `library-section.tsx` / Volume | Partial |

### Untested this pass (do not claim pass/fail)

- Full keyboard-only open/close/search cycle on live Chromium.  
- Screen reader announcement of shelf selection and dialog.  
- Contrast of `.library-subtitle`, category small counts, disclosure text on `#11100e` / blurred photo.  
- `prefers-reduced-motion` detail flight skip (code path exists; live **unverified**).

---

## 8. Technical / runtime findings

| ID | Sev | Finding | Confidence |
| --- | --- | --- | --- |
| L-12 | P3 | Book catalog is compile-time static — fine for archive v1; no loading/error states for fetch because none exists | Verified |
| L-13 | P4 | Prior page-level Impeccable browser scan showed contrast issues in **Audio/Index**, not Library markup CLI (clean when scanned narrowly earlier) | Partial / out-of-scope for Library |
| L-14 | — | Unprompted S-10 on `library.css` media queries previously triaged as **false positive** | Verified (prior triage) |
| L-15 | P4 | Console/network during Library interactions | **Unverified** this pass |

No backend/database defects claimed — none involved.

---

## 9. Complete prioritized issue register

| ID | Sev | Area | Summary | Desktop/Mobile | Repro (summary) | Expected | Actual | File | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| L-01 | P1 | Functional / UX | No reading or download path from “scientific library” detail | Both | Open any book → detail | Access text or clear “index only” framing stronger in UI hierarchy | Catalog card + return only | `book-detail.tsx` 259–282 | Verified |
| L-02 | P1 | Content UX | Sparse detail for books without summary/note | Both | Open title lacking summary vs Hadith | Honest documentation status / richer metadata | Generic disclosure; empty-feeling body | `books.ts`, `book-detail.tsx` | Verified |
| L-03 | P1 | A11y | Shelf volumes removed from tab order | Both | Tab through Library | Reach each book or equivalent list | Volumes `tabIndex={-1}` | `library-shelf.tsx` 429 | Verified |
| L-04 | P2 | Search | Metadata fields not searchable | Both | Search contribution phrase | Match contribution/note | Miss unless in title/category | `library-search.tsx` 12 | Verified |
| L-05 | P2 | Mobile UX | Control stack density / CTA fold risk | Mobile | View Library at 390×640 | Details action easy in thumb zone | Likely crowded (CSS) | `library-section.tsx`, `library.css` | Partial |
| L-06 | P2 | A11y / touch | Category pills may be &lt;44px on mobile | Mobile | Measure category radios | ≥44×44 | Compact padding rules | `library.css` | Partial |
| L-07 | P3 | Mobile UX | Search results vs shelf stacking | Mobile | Expand search, type query | Results usable without confusion | Needs live check | `library-search.tsx` | Unverified |
| L-08 | P3 | IA | Category means “jump” not “filter shelf” | Both | Select باب | Clear filtered set or labeled jump | Featured jump; full shelf remains | `library-section.tsx` 104–108 | Verified |
| L-09 | P3 | Cross-nav | Mental model split Hero vs Library search scopes | Both | Search AV terms in Hero then Library | Consistent expectations | Different corpora | Multiple | Partial |
| L-10 | P2 | A11y | Clickable dismiss layers without roles | Desktop+ | Open detail; Esc vs click chrome | Keyboard-equivalent dismiss | Esc/close OK; divs mouse-only | `book-detail.tsx` | Verified |
| L-11 | P3 | A11y | SR naming of 3D volume vs title duplication | Both | SR pass | Clear single name | Needs SR test | Volume/shelf | Unverified |
| L-12 | P3 | Technical | Static catalog — no async error UX | Both | N/A | N/A if intentional | Intentional v1 | `books.ts` | Verified |
| L-15 | P4 | Runtime | Console/network unknown | Both | Devtools while using Library | Clean console | Not captured | — | Unverified |

---

## 10. Findings by category

### 1. Confirmed functional defects

- None of the “crash / wrong book / search throws” class confirmed.  
- **Product-functional gap (L-01):** missing reader/download is a **capability absence**, not a broken handler — still a P1 for users expecting a scientific library to open texts.

### 2. Confirmed UX & accessibility problems

- L-02, L-03, L-04, L-08, L-10 (with nuance).  
- L-05, L-06 partial.

### 3. Visual inconsistencies with DESIGN.md

- **None material.** Library stage, type, gold, dark timber world align with DESIGN.md. Optical spacing / many type sizes are reconstruction, not slop.

### 4. Performance problems supported by measurements

- **None measured this pass.** 21 CSS 3D volumes + backdrop backdrop are plausible cost centers — **unverified** (mark for future performance audit).

### 5. Potential problems requiring further verification

- L-05, L-06, L-07, L-11, L-15, full keyboard/SR/contrast live suite, all listed viewports.

### 6. Intentional design decisions to preserve

- Continuous scroll section (not a separate SaaS library app shell).  
- CSS cloth 3D volumes + shelf photograph (`library-stage.webp`).  
- Four scholarly أبواب and Arabic-only catalog voice.  
- BookDetail as **archival index card** choreography (flight animation) per Phase 03 recording.  
- Client-side search without invented backend.  
- Reduced-motion shortcuts in detail flight.  
- No decorative AI book-cover imagery.

---

## 11. Screenshots / visual evidence index

| Asset | Role |
| --- | --- |
| `review/phase-03/library-desktop.png` | Committed desktop baseline |
| `review/phase-03/library-mobile.png` | Committed mobile baseline |
| `review/archive-refinement/library-desktop.png` / `library-mobile.png` | Refinement captures |
| `review/archive-refinement/library.mp4` | Motion reference |
| Fresh viewport screenshots this session | **Not captured** — treat as gap |

---

## 12. Strengths (preserve)

1. Strong authored Library identity matching DESIGN.md.  
2. Coherent 21-title recovered catalog with honest category taxonomy.  
3. Search empty/status copy in Arabic is human and useful.  
4. Dialog focus restore and scroll-lock compensation are carefully engineered.  
5. Shelf keyboard *intent* documented; arrows labeled; live region for selection.

---

## 13. Dependencies & unresolved questions

1. Will digital editions / PDFs ever ship? If no, UI should state **فهرسة فقط** more prominently (copy/IA — still a product decision).  
2. Should category radios **filter** the shelf or remain **featured jumps**?  
3. Is `PRODUCT.md` desired for audience/success criteria? (Missing today.)  
4. Live a11y lab (keyboard + SR + contrast) still required before claiming AA for Library.  
5. Dual-agent isolation was unavailable — consider re-running Agents A/B when Task tooling is stable.

---

## 14. Remediation roadmap (recommendations only — do not implement here)

### Phase A — Honesty & access (P1)

1. Clarify detail panel as archival card **or** add real document links when assets exist (L-01, L-02).  
2. Add a keyboard-accessible book list alternative or make shelf volumes focusable in a documented roving tabindex pattern (L-03).  

### Phase B — Findability (P2)

3. Extend search haystack to contribution/note/summary (L-04).  
4. Label category behavior (jump vs filter) in UI copy (L-08).  
5. Mobile: ensure details CTA and search clear the fold; bump category hit targets to ≥44px (L-05, L-06).  

### Phase C — Verify & harden

6. Live pass all viewports + keyboard + SR + contrast; file only measured issues.  
7. Optional: Impeccable `/impeccable critique the Scientific Library` after Phase A for score trend.  

---

## 15. Conclusion — five most important next problems

1. **L-01** — Catalog-only detail vs “scientific library” expectations.  
2. **L-02** — Sparse metadata for most titles.  
3. **L-03** — Shelf keyboard/tab access.  
4. **L-04** — Search field coverage.  
5. **L-05 / L-06** — Mobile density & touch targets (confirm live, then fix).

---

*End of audit. No application files were modified. Dual-agent runs aborted; remaining live checks marked unverified rather than blocked.*
