# Product
<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
Arabic-speaking Muslims who want to know what Sheikh Muhammad Ali al-Sabouni (1930–2021) said on a question: a ruling, a verse's tafsir, or a book of his. The primary visitor arrives with a question and wants the Sheikh's own answer quickly. Secondary visitors come to learn about the Sheikh and browse his books, audio and video.

## Product Purpose
A digital archive of the Sheikh's legacy. Its first job: a visitor asks a question and receives the answer **exactly as the Sheikh wrote or said it**, sourced only from his own works (book, volume, page), never a generated or paraphrased answer. Its second job: present his biography, scholarly library, fatwas, audio and video in one coherent archive.

## Positioning
Answers come strictly from al-Sabouni's own books and recordings, with citation. A general AI assistant or fatwa site cannot truthfully make this claim.

## Operating Context
- Arabic, RTL; desktop and mobile.
- Search is the primary task and must be reachable from the first screen.
- Long-form reading (fatwas, book excerpts) and listening/watching (audio, video) are core activities.

## Capabilities and Constraints
- Next.js (Pages Router), React, TypeScript, GSAP + ScrollTrigger, Lenis.
- Current search runs over a local sample index (`src/lib/arabic-search.ts`); the database structure for the Sheikh's full corpus is **undecided**.
- Video feed depends on YouTube credentials that are not yet provided (`OWNER-NEEDED.md`).
- Contact delivery webhook not yet configured.

## Brand Commitments
Binding, set by the owner:
- Palette stays: black/ink, warm milk, gold `#D2C26B`.
- The Sheikh's portrait (`public/images/portrait*.webp`) and the Hero mosque background (`public/images/mosque*.webp`) stay.
- Content and features stay; structure, rhythm, transitions and motion are open to redesign.
- Classic enough to suit the Sheikh, but not dated, and never "AI-generated looking". Quality bar: Saudi studios such as Thmanyah and Milk Network, without copying them.
- Photographs must read as one consistent set (shared tonal grade), not separate sources.

## Evidence on Hand
- Portrait, mosque, about-archive, library and Kaaba photographs (`public/images/`, graded copies in `public/images/graded/`). Kaaba photo: Adli Wahid, CC BY-SA 4.0.
- 21 book titles, sample fatwas, and an audio item ("من كنوز السنة").
- No testimonials, statistics, or official contact details exist. Never fabricate them.

## Product Principles
1. The Sheikh's words, verbatim and cited: nothing stands between the question and his answer.
2. Search first; everything else supports finding and trusting the answer.
3. One archive, one voice: every section belongs to the same continuous composition.
4. Reverence over spectacle: motion and imagery serve dignity and reading.

## Accessibility & Inclusion
WCAG 2.2 AA. Long Arabic reading comfort. Full keyboard use. Reduced-motion alternatives. Usable on low-end mobile.
