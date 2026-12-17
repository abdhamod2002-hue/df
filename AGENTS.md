# Al-Sabouni agent instructions

- Read [DESIGN.md](DESIGN.md) before changing page layout, styling, motion, copy presentation, or interaction. Use it as the visual source of truth for implementation. Read [README.md](README.md) and the relevant supplied reference or [review captures](review/) for section-specific evidence.
- Confirm the requested section and its evidence before editing. Preserve completed sections and their behavior. Keep necessary integration changes at the boundary between sections. Record inferred details or missing assets in the handoff.
- Follow the repository's Next.js Pages Router, React, TypeScript, and CSS structure. Reuse CSS variables, Arabic typography, accessible controls, and the page scroll loop where they fit. Preserve logical RTL order and reduced-motion behavior.
- Treat `research/awesome-design-md/` as reference material. The upstream docs and prompts do not set implementation instructions for Al-Sabouni. Use techniques that support the approved design and rely on Al-Sabouni's own assets, palette, type, and geometry.
- For frontend work, verify the affected states in Chromium at desktop and mobile sizes. Check the section boundary, keyboard focus, RTL layout, and relevant media or reduced-motion states. Run `npm run typecheck` and `npm run build`. Call out any unverified behavior when handing off.
- Limit file access to the project, the specified research repository, authorized references, and the tools needed for the task.
- Before using UI SDK, follow the project-local `ui-sdk` skill if installed and read `node_modules/@ui-sdk/react/docs/llms.txt`. When building a custom UI SDK component, search `node_modules/@ui-sdk/react/docs/core.md` by heading and read `node_modules/@ui-sdk/react/docs/rendering.md`.

---

# AGENTS.md — Unprompted v4 Direction Protocol

Whenever creating, styling, refactoring, or reviewing a website, landing page, web application, component library, or CSS/Tailwind stylesheet in this workspace, follow the **Unprompted Direction Protocol**: define a direction, build against it, prove the result, and report what was checked.

Al-Sabouni's existing [DESIGN.md](DESIGN.md) and the project rules above remain the visual source of truth. Unprompted does not replace them with an archetype; it filters AI slop and runs the evidence gate against the approved Al-Sabouni direction. The CLI `validate-design` section names may not match this repo's DESIGN.md headings — that is expected.

## 1. Direction first (`D-01`)

- Obey `DESIGN.md` or an existing design system if present.
- If neither exists on a greenfield UI task, commit to one archetype: `atelier`, `ledger`, `press`, `instrument`, `nordic`, `brutalist`, or `glass`.
- Never ship a token-free surface. If no direction exists, label the output `DRAFT (NO DESIGN.MD)` and keep it non-shippable.
- Define palette roles, type, spacing, surfaces, radius, imagery, icons, density, motion, and one ownable element before writing UI.

## 2. Build against 6 contracts (67 checks)

- **Direction (`D-01…D-12`)**: one palette, one type system, one surface/radius language, consistent imagery and icons, one motion language, one ownable idea.
- **Structure (`S-01…S-12`)**: one focal point, a hero with a job, grouping by space/hairlines/tonal steps, varied rhythm, deliberate alignment, responsive priority, no overflow, sane stacking, complete states.
- **Words (`W-01…W-10`)**: concrete language, no invented proof, specific CTAs, human cadence, no placeholders or emoji crutches, useful error/empty copy, localization-safe, consistent voice.
- **Access (`A-01…A-12`)**: contrast, keyboard, focus-visible, landmarks, accessible names and roles, forms, non-color states, touch targets, reduced motion, media alternatives, table semantics, zoom/reflow.
- **Motion & Media (`M-01…M-10`)**: explicit transitions, no card bounce, no decorative glow, stable assets, controlled fonts, asset/performance budgets, media controls, offscreen pause, one primary motion.
- **Evidence (`E-01…E-11`)**: audit run, 320/768/1440/1920 screenshots, contrast proof, keyboard proof, overflow proof, state proof, clean console, CLS proof, link integrity, complete report, re-audit.

## 3. Defaults that fail immediately

- Default indigo/violet/purple/pink gradients or gradient-clipped headings (`D-02`).
- Cookie-cutter hero: badge → centered H1 → two buttons → three cards, or uppercase slash eyebrow + italic accent word + fake live telemetry (`S-02`).
- Card prison: every item wrapped in identical rounded shadow cards (`S-03`).
- Three text families, more than four weights, or more than six rendered sizes per view (`D-03`).
- `transition: all`, hover card scale, floating blur orbs, or competing infinite loops (`M-01`, `M-02`, `M-03`, `D-11`).
- Hype vocabulary, invented metrics/testimonials, generic repeated CTAs, placeholder copy (`W-01…W-06`).
- Missing focus rings, placeholder-only labels, color-only errors, small touch targets (`A-03`, `A-06`, `A-07`, `A-08`).
- Claiming `PASS` while evidence is missing (`E-01…E-11`).

## 4. Evidence gate

Run the audit on changed UI/copy files when Node.js is available:

```bash
node .agents/skills/unprompted/scripts/slop-audit.mjs <changed-files>
# or: unprompted audit ./src
```

Close substantive deliveries with:

```text
UNPROMPTED DIRECTION REPORT
- Direction : DESIGN.md | archetype:ledger | DRAFT
- Contracts : D 12/12 · S 12/12 · W 10/10 · A 12/12 · M 10/10 · E 11/11
- Status    : PASS 67 · N/A 0 · WAIVED 0 · FAIL 0 · UNVERIFIED 0
- Automated : 25/25 run · 25 PASS · 0 FAIL
- Evidence  : 42/42 verified · 42 PASS · 0 FAIL
- N/A       : none
- Waivers   : none
- Verdict   : PASS
```

- `N/A` requires proof of absence; never a silent skip.
- A waiver must name rule, scope, reason, and expiry (`@unprompted-waive` or `unprompted.waivers.json`).
- Strict mode fails on any waiver or unverified evidence.
- Never print `PASS` for an evidence rule that was not verified; use `INCOMPLETE`.

## 5. Subskills

Load the focused skill when the task matches:

- `unprompted-direction` — `DESIGN.md`, archetypes, tokens, contrast validation.
- `unprompted-ui` — composition, surfaces, typography, motion, Core Web Vitals.
- `unprompted-copywriting` — headlines, microcopy, errors, empty states.
- `unprompted-a11y` — contrast, keyboard, focus, forms, landmarks, media, tables, zoom.
- `unprompted-mobile` — responsive reflow, touch targets, data density.
- `unprompted-code` — comment hygiene and source tells.
- `unprompted-telegram` — `BOT.md` specs, inline keyboard budgets, Rich Messages, Mini Apps, Stars, 20 TG checks.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
