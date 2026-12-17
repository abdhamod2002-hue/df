#!/usr/bin/env node
/**
 * /unprompted — v4 Direction Protocol Scanner & Deterministic Auto-Fixer
 * 25 automated checks across Direction, Structure, Words, Access, Motion & Media, and Evidence.
 * Repository: https://github.com/mocasus/unprompted
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const UI_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".css",
  ".scss",
  ".jsx",
  ".tsx",
  ".vue",
  ".svelte",
  ".astro"
]);

const MARKUP_EXTENSIONS = new Set([".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".astro"]);

const CODE_EXTENSIONS = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".jsx",
  ".tsx",
  ".py",
  ".go",
  ".rs"
]);

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".astro",
  "dist",
  "build",
  "out",
  "coverage",
  ".agents",
  ".claude",
  ".cursor",
  ".qwen"
]);

const BANNED_BUZZWORDS = [
  "supercharge your",
  "turbocharge your",
  "unlock the power",
  "unleash the power",
  "seamlessly integrate",
  "revolutionize your",
  "next-generation",
  "cutting-edge",
  "game-changing",
  "elevate your",
  "paradigm shift",
  "all-in-one platform for modern"
];

const PLACEHOLDER_SLOP = [
  /\blorem ipsum\b/i,
  /\bacme corp\b/i,
  /\bjohn doe\b/i,
  /\bjane doe\b/i,
  /\b(?:user|jane|john)@example\.com\b/i
];

export const AUTO_CHECKS = [
  { id: "D-03", contract: "D", name: "Type system" },
  { id: "D-05", contract: "D", name: "Spacing scale" },
  { id: "D-09", contract: "D", name: "Icon system" },
  { id: "D-11", contract: "D", name: "Motion language" },
  { id: "S-02", contract: "S", name: "Hero composition" },
  { id: "S-03", contract: "S", name: "Grouping" },
  { id: "W-01", contract: "W", name: "Specific language" },
  { id: "W-04", contract: "W", name: "Human cadence" },
  { id: "W-05", contract: "W", name: "No placeholders" },
  { id: "W-06", contract: "W", name: "No emoji crutches" },
  { id: "A-03", contract: "A", name: "Focus" },
  { id: "A-04", contract: "A", name: "Landmarks" },
  { id: "A-05", contract: "A", name: "Accessible names" },
  { id: "A-06", contract: "A", name: "Forms" },
  { id: "A-09", contract: "A", name: "Preference respect" },
  { id: "A-11", contract: "A", name: "Table semantics" },
  { id: "M-01", contract: "M", name: "Explicit transitions" },
  { id: "M-02", contract: "M", name: "State restraint" },
  { id: "M-03", contract: "M", name: "No decorative glow" },
  { id: "M-05", contract: "M", name: "Font loading" },
  { id: "M-07", contract: "M", name: "Media controls" },
  { id: "E-01", contract: "E", name: "Audit run" },
  { id: "E-09", contract: "E", name: "Link/asset integrity" },
  { id: "E-10", contract: "E", name: "Direction report" },
  { id: "E-11", contract: "E", name: "Re-audit" }
];

export const EVIDENCE_CHECKS = [
  "D-01", "D-02", "D-04", "D-06", "D-07", "D-08", "D-10", "D-12",
  "S-01", "S-04", "S-05", "S-06", "S-07", "S-08", "S-09", "S-10", "S-11", "S-12",
  "W-02", "W-03", "W-07", "W-08", "W-09", "W-10",
  "A-01", "A-02", "A-07", "A-08", "A-10", "A-12",
  "M-04", "M-06", "M-08", "M-09", "M-10",
  "E-02", "E-03", "E-04", "E-05", "E-06", "E-07", "E-08"
];

const CONTRACTS = [
  { prefix: "D", total: 12 },
  { prefix: "S", total: 12 },
  { prefix: "W", total: 10 },
  { prefix: "A", total: 12 },
  { prefix: "M", total: 10 },
  { prefix: "E", total: 11 }
];

const AUTO_IDS = new Set(AUTO_CHECKS.map((c) => c.id));
const EVIDENCE_IDS = new Set(EVIDENCE_CHECKS);
const VALID_STATUSES = new Set(["PASS", "N/A", "WAIVED", "FAIL", "UNVERIFIED"]);

function printHelp() {
  console.log(`
/unprompted — direction audit (25 automated checks + 42 evidence checks)

Usage:
  node slop-audit.mjs [paths...] [options]

Options:
  --domain <name>    Filter domain: all | ui | copy | a11y | mobile | code (default: all)
  --evidence <file>  JSON file with evidence statuses for E-02…E-08 and other evidence IDs
  --fix              Deterministically auto-fix safe CSS, accessibility, and comment slop in-place
  --dry-run          Preview --fix changes without modifying files on disk
  --gate             Output the UNPROMPTED DIRECTION REPORT
  --json             Output machine-readable JSON diagnostics
  --strict           Fail on warnings, waivers, and unverified evidence
  -h, --help         Show this help message
`.trim());
}

function collectFiles(targetPath, explicit = false, includeCode = true) {
  const results = [];
  if (!fs.existsSync(targetPath)) return results;
  const stat = fs.statSync(targetPath);

  const allowed = (ext) => UI_EXTENSIONS.has(ext) || (includeCode && CODE_EXTENSIONS.has(ext));

  if (stat.isFile()) {
    const ext = path.extname(targetPath).toLowerCase();
    if (explicit || allowed(ext)) results.push(targetPath);
    return results;
  }
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          results.push(...collectFiles(path.join(targetPath, entry.name), false, includeCode));
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (allowed(ext)) results.push(path.join(targetPath, entry.name));
      }
    }
  }
  return results;
}

function lineNumberAt(content, index) {
  return content.slice(0, index).split(/\r?\n/).length;
}

function parseWaivers(content, filePath) {
  const waivers = [];
  const pattern = /@unprompted-waive\s+([A-Z]-\d{2})\s+scope:(\w+)(?:\s+reason:"([^"]*)")?(?:\s+expires:(\S+))?/g;
  for (const match of content.matchAll(pattern)) {
    const waiver = {
      rule: match[1],
      scope: match[2],
      reason: match[3] || "",
      expires: match[4] || "",
      file: filePath,
      line: lineNumberAt(content, match.index || 0),
      valid: true,
      error: ""
    };
    if (!AUTO_IDS.has(waiver.rule) && !EVIDENCE_IDS.has(waiver.rule)) {
      waiver.valid = false;
      waiver.error = `unknown rule ${waiver.rule}`;
    } else if (!["line", "file", "page", "project"].includes(waiver.scope)) {
      waiver.valid = false;
      waiver.error = `invalid scope ${waiver.scope}`;
    } else if (!waiver.reason) {
      waiver.valid = false;
      waiver.error = "missing reason";
    } else if (!waiver.expires) {
      waiver.valid = false;
      waiver.error = "missing expiry";
    } else {
      const expiry = new Date(waiver.expires);
      if (Number.isNaN(expiry.getTime())) {
        waiver.valid = false;
        waiver.error = `invalid expiry ${waiver.expires}`;
      } else if (expiry.getTime() < Date.now()) {
        waiver.valid = false;
        waiver.error = `expired ${waiver.expires}`;
      }
    }
    waivers.push(waiver);
  }
  return waivers;
}

function waiverMatches(waiver, finding) {
  if (!waiver.valid || waiver.rule !== finding.ruleId) return false;
  if (waiver.scope === "project") return true;
  if (waiver.scope === "line") return waiver.file === finding.file && waiver.line === finding.line;
  return waiver.file === finding.file;
}

function addFinding(findings, {
  ruleId,
  scannerId,
  domain,
  severity = "WARN",
  file,
  line,
  message,
  suggestion
}) {
  findings.push({
    ruleId,
    scannerId,
    domain,
    severity,
    file,
    line,
    message,
    suggestion,
    auto: AUTO_IDS.has(ruleId),
    evidenceAssist: EVIDENCE_IDS.has(ruleId)
  });
}

export function auditFileContent(filePath, content, { domain = "all", waivers = [] } = {}) {
  const findings = [];
  const lines = content.split(/\r?\n/);
  const ext = path.extname(filePath).toLowerCase();
  const isUiFile = UI_EXTENSIONS.has(ext);
  const isMarkupFile = MARKUP_EXTENSIONS.has(ext);
  const isCodeFile = CODE_EXTENSIONS.has(ext);
  const isReferenceFile = /(?:^|[\\/])(?:reference-patterns|tokens)\.(?:html|css|scss)$/i.test(filePath) ||
    /[\\/]docs[\\/](?:index\.html|styles\.css)$/i.test(filePath);

  const want = (d) => domain === "all" || domain === d;
  const hasFocusReplacement = /focus-visible:|focus:ring|focus:outline|:focus-visible/.test(content);
  const labeledControlIds = new Set();
  for (const match of content.matchAll(/<label\b[^>]*\b(?:for|htmlFor)\s*=\s*["']([^"']+)["']/gi)) {
    labeledControlIds.add(match[1]);
  }

  function isInputLabeledAtLine(lineIdx) {
    const current = lines[lineIdx];
    if (/\baria-label(?:ledby)?\s*=/.test(current)) return true;
    const idMatch = current.match(/\bid\s*=\s*["']([^"']+)["']/i);
    if (idMatch && labeledControlIds.has(idMatch[1])) return true;
    if (/<label\b(?![^>]*\b(?:for|htmlFor)\s*=)/i.test(current)) return true;

    const winStart = Math.max(0, lineIdx - 4);
    for (let k = lineIdx - 1; k >= winStart; k--) {
      if (/<\/label>|<input\b/i.test(lines[k])) break;
      if (/<label\b(?![^>]*\b(?:for|htmlFor)\s*=)/i.test(lines[k])) return true;
    }
    return false;
  }

  const backdropBlurLines = [];
  const cardPrisonLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNum = i + 1;

    if (line.includes("slop-audit-ignore")) continue;

    // -----------------------------------------------------------------------
    // Direction & visual system
    // -----------------------------------------------------------------------
    if (isUiFile && want("ui")) {
      if (
        /\b(?:from|via|to)-(?:indigo|violet|purple|fuchsia|pink)-(?:400|500|600)\b/.test(line) ||
        (/linear-gradient/i.test(line) && /#(?:6366f1|8b5cf6|a855f7|ec4899)/i.test(line))
      ) {
        addFinding(findings, {
          ruleId: "D-02",
          scannerId: "SLOP-COL-001",
          domain: "ui",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Default AI indigo/purple/pink gradient detected.",
          suggestion: "Use a calibrated surface token or a single domain-specific accent from DESIGN.md."
        });
      }

      if (/#(?:6366f1|8b5cf6|a855f7|ec4899)\b/i.test(line) && !/linear-gradient/i.test(line)) {
        addFinding(findings, {
          ruleId: "D-02",
          scannerId: "SLOP-COL-002",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Overused default AI accent hex (#6366f1 / #8b5cf6 / #a855f7 / #ec4899).",
          suggestion: "Define semantic OKLCH/hex tokens in CSS custom properties."
        });
      }

      if (
        (/\bbg-clip-text\b/.test(line) && /\btext-transparent\b/.test(line)) ||
        (/-webkit-background-clip:\s*text/i.test(line) && /transparent/i.test(line))
      ) {
        addFinding(findings, {
          ruleId: "D-02",
          scannerId: "SLOP-COL-003",
          domain: "ui",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Gradient-clipped transparent heading text detected.",
          suggestion: "Use solid high-contrast ink unless the direction explicitly defines gradient text."
        });
      }

      if (
        /\bblur-(?:2xl|3xl|\[[4-9]\dpx\]|\[1\d\dpx\])\b/.test(line) &&
        /\brounded-full\b/.test(line) &&
        (/\babsolute\b/.test(line) || /\bopacity-\d+\b/.test(line) || /\bpointer-events-none\b/.test(line))
      ) {
        addFinding(findings, {
          ruleId: "M-03",
          scannerId: "SLOP-VIS-001",
          domain: "ui",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Decorative floating blur orb / glow blob detected.",
          suggestion: "Delete glow orbs; establish structure with 1px hairlines, asymmetry, or clean negative space."
        });
      }

      if (/\bbackdrop-blur(?:-[a-z0-9]+)?\b/.test(line) || /backdrop-filter:\s*blur/i.test(line)) {
        backdropBlurLines.push(lineNum);
      }

      if (/\brounded-(?:2xl|3xl)\b/.test(line) && /\bshadow-(?:md|lg|xl|2xl)\b/.test(line)) {
        cardPrisonLines.push(lineNum);
      }

      if (
        /\btext-(?:5xl|6xl|7xl|8xl|9xl)\b/.test(line) &&
        !/\btracking-(?:tight|tighter|\[-[0-9.]+(?:em|px)\])\b/.test(line)
      ) {
        addFinding(findings, {
          ruleId: "D-04",
          scannerId: "SLOP-TYP-001",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Large display text class missing negative optical letter-spacing.",
          suggestion: "Add `tracking-tight` (-0.025em) or `tracking-tighter` and tight leading (`leading-none`)."
        });
      }

      if (/\btransition-all\b/.test(line) || /transition:\s*all\b/i.test(line)) {
        addFinding(findings, {
          ruleId: "M-01",
          scannerId: "SLOP-MOT-001",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "`transition-all` animates layout properties and causes jank.",
          suggestion: "Explicitly transition `transform`, `opacity`, `background-color`, `color`, or `border-color`."
        });
      }

      if (/\bhover:scale-(?:105|110|115|125)\b/.test(line)) {
        addFinding(findings, {
          ruleId: "M-02",
          scannerId: "SLOP-MOT-002",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Rubbery card hover scale (`hover:scale-105+`) blurs text rendering.",
          suggestion: "Use crisp border contrast shifts, background tint steps, or subtle arrow nudges."
        });
      }

      if (
        /<(?:Sparkles|HiSparkles|IconSparkles)\b/.test(line) ||
        /\b(?:lucide-sparkles|SparklesIcon)\b/.test(line) ||
        (/<svg\b|<path\b|<linearGradient\b/i.test(line) && /\b(?:stroke|fill)=["']url\(#/i.test(line)) ||
        /M9\.937\s+15\.5A2\s+2/.test(line)
      ) {
        addFinding(findings, {
          ruleId: "D-09",
          scannerId: "SLOP-SVG-001",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "AI sparkle icon (`Sparkles`) or gradient-filled/stroked inline SVG detected.",
          suggestion: "Delete decorative AI sparkle icons and gradient SVGs; use monochrome `currentColor` icons from an established library only where functional."
        });
      }

      if (
        /\bw-(?:9|10|11|12|14)\b/.test(line) &&
        /\bh-(?:9|10|11|12|14)\b/.test(line) &&
        /\brounded-(?:lg|xl|2xl|full)\b/.test(line) &&
        /\bbg-[a-z]+-(?:400|500|600)\/(?:10|15|20|25)\b/.test(line)
      ) {
        addFinding(findings, {
          ruleId: "D-09",
          scannerId: "SLOP-SVG-002",
          domain: "ui",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Tinted translucent icon-box badge (`w-10 h-10 rounded-xl bg-*-500/10`) detected.",
          suggestion: "Remove decorative icon-in-box badges above headings; let typography and layout carry hierarchy."
        });
      }
    }

    // -----------------------------------------------------------------------
    // Words
    // -----------------------------------------------------------------------
    if (isMarkupFile && want("copy")) {
      const lower = line.toLowerCase();

      for (const phrase of BANNED_BUZZWORDS) {
        if (lower.includes(phrase)) {
          addFinding(findings, {
            ruleId: "W-01",
            scannerId: "SLOP-CPY-001",
            domain: "copy",
            severity: "ERROR",
            file: filePath,
            line: lineNum,
            message: `Banned AI marketing cliché detected: "${phrase}".`,
            suggestion: "State the concrete mechanism and measurable outcome in plain prose."
          });
          break;
        }
      }

      if (/[✨🚀⚡🔥]/.test(line)) {
        addFinding(findings, {
          ruleId: "W-06",
          scannerId: "SLOP-CPY-002",
          domain: "copy",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Decorative AI emoji crutch (✨ / 🚀 / ⚡ / 🔥) detected in UI markup.",
          suggestion: "Remove decorative emojis; use typographic indices (`01`, `02`) or clean 1.5px SVGs."
        });
      }

      for (const pattern of PLACEHOLDER_SLOP) {
        if (pattern.test(line)) {
          addFinding(findings, {
            ruleId: "W-05",
            scannerId: "SLOP-CPY-003",
            domain: "copy",
            severity: "ERROR",
            file: filePath,
            line: lineNum,
            message: "Raw placeholder copy (`Lorem ipsum` / `Acme Corp` / `John Doe` / `example.com`) detected.",
            suggestion: "Replace with domain-accurate sample identifiers and realistic copy."
          });
          break;
        }
      }

      if (
        /\b(?:trusted|loved)\s+by\s+\d[\d,+]*\s*(?:world-class\s+|modern\s+|happy\s+)?(?:teams|developers|companies|users|enterprises)\b/i.test(line) ||
        /\b10,000%\s*ROI\b/i.test(line) ||
        /\b0\.000\d+\s*ms\b/i.test(line) ||
        />[A-Z0-9][A-Z0-9\s-]{2,}\s*\/\/\s*[A-Z0-9][A-Z0-9.\s-]{2,}</.test(line)
      ) {
        addFinding(findings, {
          ruleId: "W-02",
          scannerId: "SLOP-CPY-004",
          domain: "copy",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Invented social proof, implausible benchmark claim, or `ALL CAPS // SLASH` pseudo-technical eyebrow.",
          suggestion: "Cite only verified numbers and write plain human labels instead of `CATEGORY // TAG`."
        });
      }

      if (
        /\b(?:isn['’]t just a|is not just a|more than just a|in today['’]s fast-paced|whether you['’]re a startup or|take your [a-z\s]{2,24} to the next level)\b/i.test(line)
      ) {
        addFinding(findings, {
          ruleId: "W-04",
          scannerId: "SLOP-CPY-005",
          domain: "copy",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "LLM rhetorical cadence cliché ('isn't just a...', 'in today's fast-paced...') detected.",
          suggestion: "Cut rhetorical warm-ups; state what the software does directly in the first clause."
        });
      }

      if (
        /<(?:a|button)\b[^>]*>\s*(?:get started(?:\s+for\s+free|\s+free)?|learn more|click here)\s*<\/(?:a|button)>/i.test(line)
      ) {
        addFinding(findings, {
          ruleId: "W-03",
          scannerId: "SLOP-CPY-006",
          domain: "copy",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Generic vague CTA microcopy ('Get Started' / 'Learn More' / 'Click Here') detected.",
          suggestion: "Use concrete verb-object outcomes ('Provision cluster', 'Read wire protocol', 'Export .csv')."
        });
      }
    }

    // -----------------------------------------------------------------------
    // Access
    // -----------------------------------------------------------------------
    if (isUiFile && want("a11y")) {
      if ((/\boutline-none\b/.test(line) || /outline:\s*(?:none|0)\b/i.test(line)) && !hasFocusReplacement) {
        addFinding(findings, {
          ruleId: "A-03",
          scannerId: "SLOP-A11Y-001",
          domain: "a11y",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Focus outline removed without a visible `:focus-visible` replacement.",
          suggestion: "Provide an explicit `:focus-visible` ring (`2px solid var(--accent)` with `2px` offset)."
        });
      }

      if (
        isMarkupFile &&
        /<input\b[^>]*\bplaceholder=/i.test(line) &&
        !/type=["'](?:hidden|submit|button|reset)["']/i.test(line) &&
        !isInputLabeledAtLine(i)
      ) {
        addFinding(findings, {
          ruleId: "A-06",
          scannerId: "SLOP-A11Y-002",
          domain: "a11y",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Input relies on `placeholder` without an associated `<label>` or `aria-label`.",
          suggestion: "Pair every `<input>` with a persistent visible `<label for=\"...\">`."
        });
      }

      if (isMarkupFile && /\btab(?:index|Index)\s*=\s*(?:["'][1-9]\d*["']|\{\s*[1-9]\d*\s*\})/.test(line)) {
        addFinding(findings, {
          ruleId: "A-02",
          scannerId: "SLOP-A11Y-003",
          domain: "a11y",
          severity: "ERROR",
          file: filePath,
          line: lineNum,
          message: "Positive `tabindex` (> 0) disrupts natural keyboard navigation order.",
          suggestion: "Match DOM order to visual order and use `tabindex=\"0\"` or `\"-1\"` only when needed."
        });
      }

      if (
        isMarkupFile &&
        /<img\b/i.test(line) &&
        />/.test(line) &&
        !/\b(?:width|height)\s*=/.test(line) &&
        !/\baspect-/.test(line)
      ) {
        addFinding(findings, {
          ruleId: "M-04",
          scannerId: "SLOP-VIT-001",
          domain: "a11y",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "`<img>` tag lacks explicit `width`/`height` or `aspect-*` reservation (risks CLS).",
          suggestion: "Add intrinsic `width` and `height` attributes or an explicit `aspect-ratio` rule."
        });
      }
    }

    // -----------------------------------------------------------------------
    // Responsive
    // -----------------------------------------------------------------------
    if (isUiFile && want("mobile")) {
      if (
        (/(?<![a-z]:)\bw-\[(?:[5-9]\d\d|\d{4,})px\]/.test(line) && !/\bmax-w-/.test(line)) ||
        (/\bmin-width:\s*(?:[5-9]\d\d|\d{4,})px\b/i.test(line))
      ) {
        addFinding(findings, {
          ruleId: "S-10",
          scannerId: "SLOP-MOB-001",
          domain: "mobile",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Unprefixed fixed width >= 500px risks horizontal overflow on 320px–430px phones.",
          suggestion: "Use `w-full max-w-[...]` or scope wide fixed widths behind `md:` / `lg:` breakpoints."
        });
      }

      if (
        !/\b100dvh\b|\b(?:h|min-h)-dvh\b/.test(content) &&
        (/(?<![a-z]:)\bh-screen\b/.test(line) || /\b(?:min-)?height:\s*100vh\b/i.test(line))
      ) {
        addFinding(findings, {
          ruleId: "S-10",
          scannerId: "SLOP-MOB-002",
          domain: "mobile",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "`100vh` / `h-screen` ignores mobile browser address bars and clips bottom actions.",
          suggestion: "Prefer `min-h-dvh` (`100dvh`) so full-height shells adapt to dynamic mobile viewport chrome."
        });
      }
    }

    // -----------------------------------------------------------------------
    // Code hygiene
    // -----------------------------------------------------------------------
    if (isCodeFile && want("code")) {
      if (/^\s*(?:\/\/|#)\s*[=*~-]{12,}\s*$/.test(line)) {
        const nextLine = lines[i + 1] || "";
        if (/^\s*(?:\/\/|#)\s*[^a-z\r\n]*[A-Z]{3,}/.test(nextLine)) {
          addFinding(findings, {
            ruleId: "W-04",
            scannerId: "SLOP-COD-001",
            domain: "code",
            severity: "WARN",
            file: filePath,
            line: lineNum,
            message: "AI-style ASCII section banner comment detected.",
            suggestion: "Remove decorative ASCII banners; rely on clear function/module boundaries."
          });
        }
      }

      if (
        /\b(?:console\.(?:log|info|warn|error)|print|println!)\s*\([^)]*[✨🚀⚡🔥🎉💡]/.test(line) ||
        /\/\/\s*(?:rest of (?:the )?(?:code|implementation) remains|added per user request|updated per user)/i.test(line)
      ) {
        addFinding(findings, {
          ruleId: "W-04",
          scannerId: "SLOP-COD-002",
          domain: "code",
          severity: "WARN",
          file: filePath,
          line: lineNum,
          message: "Emoji log output or LLM prompt-echo comment detected in source code.",
          suggestion: "Use structured plain-text log prefixes (`[module] message`) and delete narration stubs."
        });
      }
    }
  }

  // File-level UI checks
  if (isUiFile && want("ui")) {
    if (backdropBlurLines.length >= 3) {
      addFinding(findings, {
        ruleId: "D-06",
        scannerId: "SLOP-VIS-002",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: backdropBlurLines[0],
        message: `Multiple backdrop-blur surfaces (${backdropBlurLines.length}) without a declared blur budget.`,
        suggestion: "Record a blur budget in DESIGN.md or reduce translucency to the documented surfaces."
      });
    }

    if (cardPrisonLines.length >= 3) {
      addFinding(findings, {
        ruleId: "S-03",
        scannerId: "SLOP-LAY-001",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: cardPrisonLines[0],
        message: `Card-prison repetition (${cardPrisonLines.length} \`rounded-2xl/3xl + shadow\` containers in one file).`,
        suggestion: "Replace repetitive floating shadow cards with a shared 1px hairline matrix or ledger rows."
      });
    }
  }

  if (isUiFile && want("ui") && !isReferenceFile) {
    const typeSignals = collectTypeSignals(content, filePath);
    if (typeSignals.families > 3) {
      addFinding(findings, {
        ruleId: "D-03",
        scannerId: "SLOP-TYP-002",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: typeSignals.familyLine,
        message: `Type system uses ${typeSignals.families} families; limit is 2 text families plus one mono.`,
        suggestion: "Collapse to a display/text pair plus one monospace for data and code."
      });
    }
    if (typeSignals.weights > 4) {
      addFinding(findings, {
        ruleId: "D-03",
        scannerId: "SLOP-TYP-003",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: typeSignals.weightLine,
        message: `Type system uses ${typeSignals.weights} weights; limit is 4.`,
        suggestion: "Reuse 3–4 weights across display, body, and data roles."
      });
    }
    if (typeSignals.sizes > 6) {
      addFinding(findings, {
        ruleId: "D-03",
        scannerId: "SLOP-TYP-004",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: typeSignals.sizeLine,
        message: `View uses ${typeSignals.sizes} rendered type sizes; limit is 6 plus mono.`,
        suggestion: "Collapse one-off sizes into the direction scale and reuse component sizes."
      });
    }

    const spacingHits = findSpacingHits(content);
    for (const hit of spacingHits.slice(0, 5)) {
      addFinding(findings, {
        ruleId: "D-05",
        scannerId: "SLOP-SPC-001",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: hit.line,
        message: `Off-scale spacing value \`${hit.value}\` detected.`,
        suggestion: "Use the 4/8 spacing scale; 2px half-steps are allowed for dense UI."
      });
    }

    const motion = isReferenceFile ? { easings: 0, easingLine: 1, infinite: 0, infiniteLine: 1 } : collectMotionSignals(content);
    if (motion.infinite > 1) {
      addFinding(findings, {
        ruleId: "D-11",
        scannerId: "SLOP-MOT-003",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: motion.infiniteLine,
        message: `Competing infinite motion loops detected (${motion.infinite}).`,
        suggestion: "Keep one motion language and one dominant loop per view."
      });
    }
    if (motion.easings > 2) {
      addFinding(findings, {
        ruleId: "D-11",
        scannerId: "SLOP-MOT-004",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: motion.easingLine,
        message: `Motion uses ${motion.easings} distinct easing curves; limit is one family.`,
        suggestion: "Standardize on one easing family and a short duration scale."
      });
    }
  }

  if (isMarkupFile && want("ui")) {
    const heroHit = findCookieCutterHero(content);
    if (heroHit) {
      addFinding(findings, {
        ruleId: "S-02",
        scannerId: "SLOP-HERO-001",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: heroHit,
        message: "Cookie-cutter hero stack detected (centered gradient H1 + badge + three-card grid).",
        suggestion: "Give the hero a specific job: asymmetric proof, editorial masthead, or workspace-first."
      });
    }
  }

  if (isMarkupFile && want("a11y")) {
    const heading = findHeadingIssue(content, filePath);
    if (heading) {
      addFinding(findings, {
        ruleId: "A-04",
        scannerId: "SLOP-LAND-001",
        domain: "a11y",
        severity: "WARN",
        file: filePath,
        line: heading.line,
        message: heading.message,
        suggestion: "Use one `<h1>`, no skipped levels, and one `<main>` landmark on page documents."
      });
    }

    const nameHits = findAccessibleNameHits(content);
    for (const hit of nameHits.slice(0, 5)) {
      addFinding(findings, {
        ruleId: "A-05",
        scannerId: "SLOP-NAME-001",
        domain: "a11y",
        severity: "WARN",
        file: filePath,
        line: hit.line,
        message: hit.message,
        suggestion: "Add an accessible name or correct role; use a button for actions and a link for navigation."
      });
    }
  }

  if (isUiFile && want("a11y")) {
    if (/\b(?:animation|animate-)/.test(content) && !/prefers-reduced-motion/.test(content)) {
      addFinding(findings, {
        ruleId: "A-09",
        scannerId: "SLOP-REDUCE-001",
        domain: "a11y",
        severity: "WARN",
        file: filePath,
        line: lineNumberAt(content, content.search(/\b(?:animation|animate-)/)),
        message: "Animation is present without a `prefers-reduced-motion` path.",
        suggestion: "Wrap non-essential motion in `@media (prefers-reduced-motion: reduce)` and keep content visible."
      });
    }

    const tableHit = findTableIssue(content);
    if (tableHit) {
      addFinding(findings, {
        ruleId: "A-11",
        scannerId: "SLOP-TABLE-001",
        domain: "a11y",
        severity: "WARN",
        file: filePath,
        line: tableHit.line,
        message: tableHit.message,
        suggestion: "Use `<caption>`, `<th scope=\"col|row\">`, and real header cells for data tables."
      });
    }
  }

  if (isUiFile && want("ui")) {
    const fontHit = findFontLoadingIssue(content);
    if (fontHit) {
      addFinding(findings, {
        ruleId: "M-05",
        scannerId: "SLOP-FONT-001",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: fontHit.line,
        message: fontHit.message,
        suggestion: "Self-host or preload fonts, add `font-display: swap`, and avoid blocking font imports."
      });
    }
  }

  if (isMarkupFile && want("ui")) {
    const mediaHit = findMediaControlIssue(content);
    if (mediaHit) {
      addFinding(findings, {
        ruleId: "M-07",
        scannerId: "SLOP-MEDIA-001",
        domain: "ui",
        severity: "WARN",
        file: filePath,
        line: mediaHit.line,
        message: mediaHit.message,
        suggestion: "Add visible controls and a poster; never autoplay with sound."
      });
    }
  }

  if (isMarkupFile && want("ui")) {
    const linkHits = findBrokenLocalLinks(filePath, content);
    for (const hit of linkHits.slice(0, 5)) {
      addFinding(findings, {
        ruleId: "E-09",
        scannerId: "SLOP-LINK-001",
        domain: "ui",
        severity: "ERROR",
        file: filePath,
        line: hit.line,
        message: `Missing local asset or page: ${hit.target}`,
        suggestion: "Fix the relative path or add the missing public asset."
      });
    }
  }

  for (const finding of findings) {
    const waiver = waivers.find((candidate) => waiverMatches(candidate, finding));
    if (waiver) {
      finding.waived = true;
      finding.waiver = waiver;
    }
  }

  return findings;
}

function collectTypeSignals(content, filePath) {
  if (/tokens?\.(?:css|scss)$|theme\.(?:css|scss)$/i.test(filePath)) {
    return { families: 0, weights: 0, sizes: 0, familyLine: 1, weightLine: 1, sizeLine: 1 };
  }

  const families = new Set();
  const weights = new Set();
  const sizes = new Set();
  let familyLine = 1;
  let weightLine = 1;
  let sizeLine = 1;
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const match of line.matchAll(/font-family\s*:\s*([^;}\n]+)/gi)) {
      if (families.size === 0) familyLine = i + 1;
      families.add(match[1].trim().toLowerCase());
    }
    for (const match of line.matchAll(/\bfont-(sans|serif|mono|display|body|heading)\b/g)) {
      if (families.size === 0) familyLine = i + 1;
      families.add(match[1]);
    }
    for (const match of line.matchAll(/font-weight\s*:\s*([^;}\n]+)/gi)) {
      if (weights.size === 0) weightLine = i + 1;
      weights.add(match[1].trim().toLowerCase());
    }
    for (const match of line.matchAll(/\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/g)) {
      if (weights.size === 0) weightLine = i + 1;
      weights.add(match[1]);
    }
    for (const match of line.matchAll(/font-size\s*:\s*([^;}\n]+)/gi)) {
      if (sizes.size === 0) sizeLine = i + 1;
      sizes.add(match[1].trim().toLowerCase());
    }
    for (const match of line.matchAll(/\btext-(xs|sm|base|lg|xl|[2-9]xl)\b/g)) {
      if (sizes.size === 0) sizeLine = i + 1;
      sizes.add(match[1]);
    }
  }

  return {
    families: families.size,
    weights: weights.size,
    sizes: sizes.size,
    familyLine,
    weightLine,
    sizeLine
  };
}

function findSpacingHits(content) {
  const hits = [];
  const lines = content.split(/\r?\n/);
  const properties = /(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)?\s*:\s*(\d+)px/gi;
  const arbitrary = /\b(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|space-x|space-y)-\[(\d+)px\]/g;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const match of line.matchAll(properties)) {
      const value = Number(match[1]);
      if (value > 1 && value % 2 !== 0) {
        hits.push({ line: i + 1, value: `${value}px` });
      }
    }
    for (const match of line.matchAll(arbitrary)) {
      const value = Number(match[1]);
      if (value > 1 && value % 2 !== 0) {
        hits.push({ line: i + 1, value: `${value}px` });
      }
    }
  }
  return hits;
}

function collectMotionSignals(content) {
  const easings = new Set();
  let easingLine = 1;
  let infiniteLine = 1;
  let infinite = 0;
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const match of line.matchAll(/cubic-bezier\(([^)]+)\)/gi)) {
      if (easings.size === 0) easingLine = i + 1;
      easings.add(match[1].replace(/\s+/g, " ").trim());
    }
    for (const match of line.matchAll(/\bease-(in|out|in-out|linear|\[[^\]]+\])\b/g)) {
      if (easings.size === 0) easingLine = i + 1;
      easings.add(match[1]);
    }
    if (/\binfinite\b/.test(line) || /\banimate-(?:spin|pulse|bounce|ping)\b/.test(line)) {
      if (infinite === 0) infiniteLine = i + 1;
      infinite++;
    }
  }

  return { easings: easings.size, easingLine, infinite, infiniteLine };
}

function findCookieCutterHero(content) {
  if (!/\btext-center\b/.test(content)) return null;
  const hasGradientHero = /<h1[^>]*\b(?:bg-clip-text|bg-gradient-to-)/i.test(content);
  const hasBadge = /\brounded-full\b/.test(content) && /\b(?:inline-flex|inline-block)\b/.test(content);
  const hasThreeCards = /\bgrid-cols-3\b/.test(content);
  if (hasGradientHero && hasBadge && hasThreeCards) {
    const index = content.search(/<h1[^>]*\b(?:bg-clip-text|bg-gradient-to-)/i);
    return lineNumberAt(content, Math.max(0, index));
  }
  return null;
}

function findHeadingIssue(content, filePath) {
  const isPage = /<html\b|<body\b|<main\b|<h1\b/i.test(content) || /(?:^|[\\/])(?:page|index|layout)\.(?:html|jsx|tsx|vue|svelte|astro)$/i.test(filePath);
  if (!isPage) return null;

  const headings = [...content.matchAll(/<h([1-6])\b/gi)].map((match) => ({
    level: Number(match[1]),
    index: match.index || 0
  }));
  if (headings.length === 0) return null;

  const h1Count = headings.filter((h) => h.level === 1).length;
  if (h1Count > 1) {
    return { line: lineNumberAt(content, headings.find((h) => h.level === 1).index), message: "Page has more than one `<h1>`." };
  }
  if (headings[0].level > 1) {
    return { line: lineNumberAt(content, headings[0].index), message: `First heading is <h${headings[0].level}>; expected <h1>.` };
  }
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i - 1].level > 1) {
      return { line: lineNumberAt(content, headings[i].index), message: `Heading level jumps from <h${headings[i - 1].level}> to <h${headings[i].level}>.` };
    }
  }
  if (/<html\b|<body\b/i.test(content) && !/<main\b/i.test(content)) {
    return { line: lineNumberAt(content, content.search(/<body\b/i) >= 0 ? content.search(/<body\b/i) : 0), message: "Page document has no `<main>` landmark." };
  }
  return null;
}

function findAccessibleNameHits(content) {
  const hits = [];
  const iconButton = /<button\b([^>]*)>\s*(?:<svg[\s\S]*?<\/svg>|<[A-Z]\w*\b[^>]*\/?>)\s*<\/button>/gi;
  for (const match of content.matchAll(iconButton)) {
    if (!/\baria-label(?:ledby)?\s*=|\btitle\s*=/i.test(match[1])) {
      hits.push({
        line: lineNumberAt(content, match.index || 0),
        message: "Icon-only button has no accessible name."
      });
    }
  }

  const iconLink = /<a\b([^>]*)>\s*(?:<svg[\s\S]*?<\/svg>|<[A-Z]\w*\b[^>]*\/?>)\s*<\/a>/gi;
  for (const match of content.matchAll(iconLink)) {
    if (!/\baria-label(?:ledby)?\s*=|\btitle\s*=/i.test(match[1])) {
      hits.push({
        line: lineNumberAt(content, match.index || 0),
        message: "Icon-only link has no accessible name."
      });
    }
  }

  const clickableDiv = /<div\b([^>]*\bon(?:click|Click)\s*=[^>]*)>/g;
  for (const match of content.matchAll(clickableDiv)) {
    if (!/\brole\s*=/.test(match[1])) {
      hits.push({
        line: lineNumberAt(content, match.index || 0),
        message: "Clickable `<div>` has no role; use a button for actions."
      });
    }
  }

  const images = /<img\b([^>]*)>/gi;
  for (const match of content.matchAll(images)) {
    if (!/\balt\s*=/.test(match[1]) && !/\baria-hidden\s*=/.test(match[1])) {
      hits.push({
        line: lineNumberAt(content, match.index || 0),
        message: "`<img>` has no `alt` or `aria-hidden`."
      });
    }
  }

  return hits;
}

function findTableIssue(content) {
  if (!/<table\b/i.test(content)) return null;
  if (!/<th\b/i.test(content)) {
    return { line: lineNumberAt(content, content.search(/<table\b/i)), message: "Data table has no `<th>` header cells." };
  }
  if (!/<th\b[^>]*\bscope\s*=/i.test(content)) {
    return { line: lineNumberAt(content, content.search(/<th\b/i)), message: "Table headers lack `scope`." };
  }
  if (!/<caption\b/i.test(content)) {
    return { line: lineNumberAt(content, content.search(/<table\b/i)), message: "Data table lacks a `<caption>`." };
  }
  return null;
}

function findFontLoadingIssue(content) {
  if (/@import\s+url\([^)]*fonts\.googleapis\.com/i.test(content)) {
    return { line: lineNumberAt(content, content.search(/@import\s+url\([^)]*fonts\.googleapis\.com/i)), message: "Blocking Google Fonts `@import` detected." };
  }
  const fontFaces = [...content.matchAll(/@font-face\s*\{[\s\S]*?\}/gi)];
  if (fontFaces.length > 4) {
    return { line: lineNumberAt(content, fontFaces[4].index || 0), message: `More than 4 \`@font-face\` declarations (${fontFaces.length}).` };
  }
  for (const match of fontFaces) {
    if (!/font-display\s*:/i.test(match[0])) {
      return { line: lineNumberAt(content, match.index || 0), message: "`@font-face` rule lacks `font-display`." };
    }
  }
  return null;
}

function findMediaControlIssue(content) {
  const videos = [...content.matchAll(/<video\b([^>]*)>/gi)];
  for (const match of videos) {
    if (!/\bcontrols\b/i.test(match[1])) {
      return { line: lineNumberAt(content, match.index || 0), message: "`<video>` has no `controls`." };
    }
    if (/\bautoplay\b/i.test(match[1]) && !/\bmuted\b/i.test(match[1])) {
      return { line: lineNumberAt(content, match.index || 0), message: "`<video autoplay>` is not muted." };
    }
  }
  const audios = [...content.matchAll(/<audio\b([^>]*)>/gi)];
  for (const match of audios) {
    if (!/\bcontrols\b/i.test(match[1])) {
      return { line: lineNumberAt(content, match.index || 0), message: "`<audio>` has no `controls`." };
    }
  }
  return null;
}

function findBrokenLocalLinks(filePath, content) {
  const hits = [];
  const baseDir = path.dirname(filePath);
  const pattern = /(?:href|src)\s*=\s*["'](\.\/[^"']+|\.\.\/[^"']+)["']/gi;
  for (const match of content.matchAll(pattern)) {
    const target = match[1].split(/[?#]/)[0];
    if (!/\.[a-z0-9]+$/i.test(target)) continue;
    const resolved = path.resolve(baseDir, target);
    if (!fs.existsSync(resolved)) {
      hits.push({ line: lineNumberAt(content, match.index || 0), target });
    }
  }
  return hits;
}

export function computeScore(findings) {
  let errors = 0;
  let warnings = 0;
  for (const f of findings) {
    if (f.severity === "ERROR") errors++;
    else warnings++;
  }
  const raw = 100 - errors * 12 - warnings * 4;
  const score = Math.max(0, Math.min(100, raw));
  let grade = "F";
  if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 60) grade = "D";

  return { score, grade, errors, warnings };
}

function collectSignals(fileEntries) {
  const signals = {
    uiFiles: 0,
    markupFiles: 0,
    pageFiles: 0,
    codeFiles: 0,
    formCount: 0,
    tableCount: 0,
    mediaCount: 0,
    animationCount: 0,
    fontCount: 0,
    localLinkCount: 0
  };

  for (const { file, content } of fileEntries) {
    const ext = path.extname(file).toLowerCase();
    if (UI_EXTENSIONS.has(ext)) signals.uiFiles++;
    if (MARKUP_EXTENSIONS.has(ext)) signals.markupFiles++;
    if (CODE_EXTENSIONS.has(ext)) signals.codeFiles++;
    if (/<html\b|<body\b|<main\b|<h1\b/i.test(content) || /(?:^|[\\/])(?:page|index|layout)\.(?:html|jsx|tsx|vue|svelte|astro)$/i.test(file)) {
      signals.pageFiles++;
    }
    if (/<(?:input|select|textarea)\b/i.test(content)) signals.formCount++;
    if (/<table\b/i.test(content)) signals.tableCount++;
    if (/<(?:video|audio)\b/i.test(content)) signals.mediaCount++;
    if (/\b(?:animation|animate-)/.test(content)) signals.animationCount++;
    if (/@font-face|fonts\.googleapis\.com/i.test(content)) signals.fontCount++;
    if (/(?:href|src)\s*=\s*["'](?:\.\/|\.\.\/)[^"']+\.[a-z0-9]+["']/i.test(content)) signals.localLinkCount++;
  }

  return signals;
}

function autoApplicable(id, signals) {
  switch (id) {
    case "D-03":
    case "D-05":
    case "D-09":
    case "D-11":
    case "S-03":
    case "A-03":
    case "M-01":
    case "M-02":
    case "M-03":
      return signals.uiFiles > 0;
    case "S-02":
    case "A-05":
      return signals.markupFiles > 0;
    case "W-01":
    case "W-05":
      return signals.markupFiles > 0;
    case "W-04":
    case "W-06":
      return signals.markupFiles + signals.codeFiles > 0;
    case "A-04":
      return signals.pageFiles > 0;
    case "A-06":
      return signals.formCount > 0;
    case "A-09":
      return signals.animationCount > 0;
    case "A-11":
      return signals.tableCount > 0;
    case "M-05":
      return signals.fontCount > 0;
    case "M-07":
      return signals.mediaCount > 0;
    case "E-01":
    case "E-10":
      return true;
    case "E-09":
      return signals.localLinkCount > 0;
    case "E-11":
      return true;
    default:
      return signals.uiFiles > 0;
  }
}

function buildAutoStatuses(findings, signals, { reaudited = false } = {}) {
  const statuses = {};
  for (const check of AUTO_CHECKS) {
    const id = check.id;
    if (id === "E-01" || id === "E-10") {
      statuses[id] = { id, status: "PASS", reason: "", proof: "audit executed" };
      continue;
    }
    if (id === "E-11") {
      statuses[id] = reaudited
        ? { id, status: "PASS", reason: "", proof: "re-audit executed" }
        : { id, status: "N/A", reason: "no fixes followed the first audit", proof: "audit-only run" };
      continue;
    }

    const hits = findings.filter((f) => f.ruleId === id && f.auto);
    const active = hits.filter((f) => !f.waived);
    if (active.length > 0) {
      statuses[id] = { id, status: "FAIL", reason: `${active.length} finding(s)`, proof: "" };
    } else if (hits.length > 0) {
      statuses[id] = { id, status: "WAIVED", reason: "all findings waived", proof: "" };
    } else if (!autoApplicable(id, signals)) {
      statuses[id] = { id, status: "N/A", reason: "no applicable surface in scanned files", proof: "source scan" };
    } else {
      statuses[id] = { id, status: "PASS", reason: "", proof: "source scan" };
    }
  }
  return statuses;
}

function normalizeEvidenceEntry(entry) {
  if (typeof entry === "string") {
    return { status: entry.toUpperCase(), reason: "", proof: "" };
  }
  if (entry && typeof entry === "object") {
    return {
      status: String(entry.status || "UNVERIFIED").toUpperCase(),
      reason: entry.reason || "",
      proof: entry.proof || ""
    };
  }
  return { status: "UNVERIFIED", reason: "", proof: "" };
}

function buildEvidenceStatuses(evidenceInput = null) {
  const statuses = {};
  for (const id of EVIDENCE_CHECKS) {
    statuses[id] = { id, status: "UNVERIFIED", reason: "no evidence supplied", proof: "" };
  }

  if (!evidenceInput) return statuses;

  const source = evidenceInput.statuses || evidenceInput;
  for (const [id, entry] of Object.entries(source)) {
    if (!EVIDENCE_IDS.has(id)) continue;
    const normalized = normalizeEvidenceEntry(entry);
    if (!VALID_STATUSES.has(normalized.status) || normalized.status === "WAIVED") {
      statuses[id] = {
        id,
        status: "UNVERIFIED",
        reason: normalized.reason || `unsupported evidence status ${normalized.status}`,
        proof: normalized.proof
      };
      continue;
    }
    if (normalized.status === "N/A" && !normalized.proof) {
      statuses[id] = {
        id,
        status: "UNVERIFIED",
        reason: normalized.reason || "N/A without proof",
        proof: ""
      };
      continue;
    }
    statuses[id] = { id, ...normalized };
  }
  return statuses;
}

function buildVerdict(autoStatuses, evidenceStatuses, waiverErrors, strict) {
  const all = [...Object.values(autoStatuses), ...Object.values(evidenceStatuses)];
  if (waiverErrors.length > 0) return "FAIL";
  if (all.some((s) => s.status === "FAIL")) return "FAIL";
  if (strict && all.some((s) => s.status === "WAIVED" || s.status === "UNVERIFIED")) return "FAIL";
  if (strict && all.some((s) => s.status === "N/A" && !s.proof)) return "FAIL";
  if (all.some((s) => s.status === "UNVERIFIED")) return "INCOMPLETE";
  if (all.some((s) => s.status === "WAIVED")) return "PASS WITH WAIVERS";
  return "PASS";
}

export function formatDirectionReport(report, projectRoot = process.cwd()) {
  const hasDesignMd = fs.existsSync(path.join(projectRoot, "DESIGN.md"));
  const autoStatuses = report.autoStatuses || {};
  const evidenceStatuses = report.evidenceStatuses || {};
  const all = [...Object.values(autoStatuses), ...Object.values(evidenceStatuses)];
  const count = (status) => all.filter((s) => s.status === status).length;
  const autoValues = Object.values(autoStatuses);
  const evidenceValues = Object.values(evidenceStatuses);

  const contractLines = CONTRACTS.map((contract) => {
    const ids = [
      ...AUTO_CHECKS.filter((c) => c.contract === contract.prefix).map((c) => c.id),
      ...EVIDENCE_CHECKS.filter((id) => id.startsWith(`${contract.prefix}-`))
    ];
    const pass = ids.filter((id) => (autoStatuses[id] || evidenceStatuses[id])?.status === "PASS").length;
    const nonPass = ids
      .map((id) => ({ id, status: (autoStatuses[id] || evidenceStatuses[id])?.status }))
      .filter((entry) => entry.status && entry.status !== "PASS");
    const suffix = nonPass.length > 0
      ? ` (${nonPass.map((entry) => `${entry.id} ${entry.status}`).join(", ")})`
      : "";
    return `${contract.prefix} ${pass}/${contract.total}${suffix}`;
  }).join(" · ");

  const naItems = all.filter((s) => s.status === "N/A");
  const naLine = naItems.length === 0
    ? "none"
    : naItems.map((s) => `${s.id}${s.reason ? ` (${s.reason})` : ""}`).join("; ");

  const validWaivers = (report.waivers || []).filter((w) => w.valid);
  const waiverErrors = report.waiverErrors || [];
  const waiverLine = [...validWaivers.map((w) => `${w.rule}@${w.scope} (expires ${w.expires})`), ...waiverErrors]
    .join("; ") || "none";

  const evidenceVerified = evidenceValues.filter((s) => s.status === "PASS" || s.status === "N/A").length;
  const verdict = report.verdict || buildVerdict(autoStatuses, evidenceStatuses, waiverErrors, false);

  return [
    "UNPROMPTED DIRECTION REPORT",
    `- Direction : ${hasDesignMd ? "DESIGN.md applied" : "DRAFT (NO DESIGN.MD)"}`,
    `- Contracts : ${contractLines}`,
    `- Status    : PASS ${count("PASS")} · N/A ${count("N/A")} · WAIVED ${count("WAIVED")} · FAIL ${count("FAIL")} · UNVERIFIED ${count("UNVERIFIED")}`,
    `- Automated : ${autoValues.length}/${AUTO_CHECKS.length} run · ${autoValues.filter((s) => s.status === "PASS").length} PASS · ${autoValues.filter((s) => s.status === "FAIL").length} FAIL · ${autoValues.filter((s) => s.status === "N/A").length} N/A`,
    `- Evidence  : ${evidenceVerified}/${EVIDENCE_CHECKS.length} verified · ${evidenceValues.filter((s) => s.status === "PASS").length} PASS · ${evidenceValues.filter((s) => s.status === "FAIL").length} FAIL · ${evidenceValues.filter((s) => s.status === "UNVERIFIED").length} UNVERIFIED`,
    `- N/A       : ${naLine}`,
    `- Waivers   : ${waiverLine}`,
    `- Verdict   : ${verdict}`
  ].join("\n");
}

export function formatDeliveryGate(report, projectRoot = process.cwd()) {
  return formatDirectionReport(report, projectRoot);
}

export function runAudit(targetPaths, {
  domain = "all",
  evidence = null,
  strict = false,
  projectRoot = process.cwd(),
  reaudited = false
} = {}) {
  const includeCode = domain === "all" || domain === "code";
  const uniqueFiles = new Set();

  for (const target of targetPaths) {
    const resolved = path.resolve(target);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Target path does not exist: ${target}`);
    }
    const isFile = fs.statSync(resolved).isFile();
    for (const file of collectFiles(resolved, isFile, includeCode)) {
      uniqueFiles.add(file);
    }
  }

  const fileEntries = [];
  const waivers = [];
  const waiverErrors = [];

  const projectWaiverPath = path.join(projectRoot, "unprompted.waivers.json");
  if (fs.existsSync(projectWaiverPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(projectWaiverPath, "utf8"));
      for (const item of parsed.waivers || []) {
        const waiver = {
          rule: item.rule,
          scope: item.scope || "project",
          reason: item.reason || "",
          expires: item.expires || "",
          file: projectWaiverPath,
          line: 1,
          valid: true,
          error: ""
        };
        if (!AUTO_IDS.has(waiver.rule) && !EVIDENCE_IDS.has(waiver.rule)) {
          waiver.valid = false;
          waiver.error = `unknown rule ${waiver.rule}`;
        } else if (!waiver.reason) {
          waiver.valid = false;
          waiver.error = "missing reason";
        } else if (!waiver.expires) {
          waiver.valid = false;
          waiver.error = "missing expiry";
        } else if (new Date(waiver.expires).getTime() < Date.now()) {
          waiver.valid = false;
          waiver.error = `expired ${waiver.expires}`;
        }
        waivers.push(waiver);
      }
    } catch (err) {
      waiverErrors.push(`unprompted.waivers.json: ${err.message}`);
    }
  }

  for (const file of uniqueFiles) {
    const content = fs.readFileSync(file, "utf8");
    fileEntries.push({ file, content });
    for (const waiver of parseWaivers(content, file)) {
      waivers.push(waiver);
    }
  }

  const allFindings = [];
  for (const { file, content } of fileEntries) {
    allFindings.push(...auditFileContent(file, content, { domain, waivers }));
  }

  for (const waiver of waivers) {
    if (!waiver.valid) {
      waiverErrors.push(`${path.relative(projectRoot, waiver.file).replace(/\\/g, "/")}:${waiver.line} ${waiver.rule} ${waiver.error}`);
    }
  }

  const summary = computeScore(allFindings);
  const signals = collectSignals(fileEntries);
  const autoStatuses = buildAutoStatuses(allFindings, signals, { reaudited });
  const evidenceStatuses = buildEvidenceStatuses(evidence);
  const verdict = buildVerdict(autoStatuses, evidenceStatuses, waiverErrors, strict);

  return {
    domain,
    filesScanned: uniqueFiles.size,
    ...summary,
    findings: allFindings,
    signals,
    autoStatuses,
    evidenceStatuses,
    waivers,
    waiverErrors,
    verdict,
    strict
  };
}

export function auditSource(filePath, content, {
  domain = "all",
  evidence = null,
  strict = false,
  reaudited = false
} = {}) {
  const waivers = parseWaivers(content, filePath);
  const findings = auditFileContent(filePath, content, { domain, waivers });
  const signals = collectSignals([{ file: filePath, content }]);
  const autoStatuses = buildAutoStatuses(findings, signals, { reaudited });
  const evidenceStatuses = buildEvidenceStatuses(evidence);
  const waiverErrors = waivers.filter((w) => !w.valid).map((w) => `${w.rule} ${w.error}`);
  const verdict = buildVerdict(autoStatuses, evidenceStatuses, waiverErrors, strict);

  return {
    domain,
    filesScanned: 1,
    ...computeScore(findings),
    findings,
    signals,
    autoStatuses,
    evidenceStatuses,
    waivers,
    waiverErrors,
    verdict,
    strict
  };
}

export function fixFileContent(filePath, content) {
  const ext = path.extname(filePath).toLowerCase();
  const isUiFile = UI_EXTENSIONS.has(ext);
  const isCodeFile = CODE_EXTENSIONS.has(ext);
  const hasFocusVisible = /focus-visible:|focus:ring|:focus-visible/.test(content);

  const lines = content.split(/\r?\n/);
  const lineEnding = content.includes("\r\n") ? "\r\n" : "\n";
  const outLines = [];
  const appliedRules = new Set();
  let changesCount = 0;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    if (isCodeFile && /^\s*(?:\/\/|#)\s*[=*~-]{12,}\s*$/.test(line)) {
      const mid = lines[i + 1] || "";
      const bot = lines[i + 2] || "";
      if (/^\s*(?:\/\/|#)\s*[^a-z\r\n]*[A-Z]{3,}/.test(mid) && /^\s*(?:\/\/|#)\s*[=*~-]{12,}\s*$/.test(bot)) {
        appliedRules.add("W-04");
        changesCount++;
        i += 2;
        continue;
      }
      appliedRules.add("W-04");
      changesCount++;
      continue;
    }

    const beforeLine = line;

    if (/[✨🚀⚡🔥🎉💡🎯]/.test(line)) {
      const cleaned = line.replace(/[✨🚀⚡🔥🎉💡🎯]\s*/g, "");
      if (cleaned !== line) {
        line = cleaned;
        appliedRules.add(isUiFile ? "W-06" : "W-04");
      }
    }

    if (isUiFile) {
      if (/\btransition-all\b/.test(line)) {
        line = line.replace(/\btransition-all\b/g, "transition-colors");
        appliedRules.add("M-01");
      }
      if (/transition:\s*all\b/i.test(line)) {
        line = line.replace(
          /transition:\s*all(\s+[^;}"']+)?/gi,
          (_, timing = " 150ms ease") =>
            `transition: background-color${timing}, border-color${timing}, color${timing}, opacity${timing}`
        );
        appliedRules.add("M-01");
      }

      if (/\bhover:scale-(?:105|110|115|125)\b/.test(line)) {
        line = line.replace(/\s*\bhover:scale-(?:105|110|115|125)\b/g, "");
        appliedRules.add("M-02");
      }

      if (!hasFocusVisible && /\boutline-none\b/.test(line) && !/focus-visible:/.test(line)) {
        line = line.replace(
          /\boutline-none\b/g,
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
        );
        appliedRules.add("A-03");
      }

      if (/(?<![a-z]:)\bh-screen\b/.test(line)) {
        line = line.replace(/(?<![a-z]:)\bh-screen\b/g, "min-h-dvh");
        appliedRules.add("S-10");
      }
      if (/\bheight:\s*100vh\b/i.test(line)) {
        line = line.replace(/\bheight:\s*100vh\b/gi, "min-height: 100dvh");
        appliedRules.add("S-10");
      }
    }

    if (line !== beforeLine) changesCount++;
    outLines.push(line);
  }

  const output = outLines.join(lineEnding);
  return {
    changed: output !== content,
    changesCount,
    appliedRules: [...appliedRules],
    output
  };
}

export function runFix(targetPaths, { dryRun = false } = {}) {
  const uniqueFiles = new Set();
  for (const target of targetPaths) {
    const resolved = path.resolve(target);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Target path does not exist: ${target}`);
    }
    const isFile = fs.statSync(resolved).isFile();
    for (const file of collectFiles(resolved, isFile, true)) {
      uniqueFiles.add(file);
    }
  }

  const modifiedFiles = [];
  let totalChanges = 0;

  for (const file of uniqueFiles) {
    const original = fs.readFileSync(file, "utf8");
    const res = fixFileContent(file, original);
    if (res.changed) {
      if (!dryRun) {
        fs.writeFileSync(file, res.output, "utf8");
      }
      totalChanges += res.changesCount;
      modifiedFiles.push({
        file,
        changesCount: res.changesCount,
        appliedRules: res.appliedRules
      });
    }
  }

  return {
    filesScanned: uniqueFiles.size,
    filesModified: modifiedFiles.length,
    totalChanges,
    dryRun,
    modifiedFiles
  };
}

export function runFixCli(args) {
  const dryRun = args.includes("--dry-run");
  const jsonMode = args.includes("--json");
  const paths = args.filter((a) => !a.startsWith("-"));
  const targets = paths.length > 0 ? paths : ["."];

  const summary = runFix(targets, { dryRun });
  if (jsonMode) {
    console.log(
      JSON.stringify(
        {
          ...summary,
          modifiedFiles: summary.modifiedFiles.map((m) => ({
            ...m,
            file: path.relative(process.cwd(), m.file).replace(/\\/g, "/")
          }))
        },
        null,
        2
      )
    );
    return 0;
  }

  const modeLabel = dryRun ? "DRY RUN (no files written)" : "APPLIED";
  console.log(`/unprompted fix — ${modeLabel}: ${summary.totalChanges} fix(es) across ${summary.filesModified}/${summary.filesScanned} file(s).`);
  for (const item of summary.modifiedFiles) {
    const rel = path.relative(process.cwd(), item.file).replace(/\\/g, "/");
    console.log(`  [fixed] ${rel} (${item.changesCount} change(s): ${item.appliedRules.join(", ")})`);
  }
  return 0;
}

export function runAuditCli(args) {
  if (args.includes("-h") || args.includes("--help")) {
    printHelp();
    return 0;
  }

  if (args.includes("--fix")) {
    return runFixCli(args);
  }

  const jsonMode = args.includes("--json");
  const gateMode = args.includes("--gate");
  const strictMode = args.includes("--strict");
  const domainIdx = args.indexOf("--domain");
  const domain = domainIdx !== -1 ? args[domainIdx + 1] : "all";
  const evidenceIdx = args.indexOf("--evidence");
  const evidencePath = evidenceIdx !== -1 ? args[evidenceIdx + 1] : null;

  let evidence = null;
  if (evidencePath) {
    try {
      evidence = JSON.parse(fs.readFileSync(path.resolve(evidencePath), "utf8"));
    } catch (err) {
      console.error(`[slop-audit] Invalid evidence file: ${err.message}`);
      return 2;
    }
  }

  const paths = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--domain" || args[i] === "--evidence") {
      i++;
      continue;
    }
    if (!args[i].startsWith("-")) paths.push(args[i]);
  }
  const targets = paths.length > 0 ? paths : ["."];

  let report;
  try {
    report = runAudit(targets, { domain, evidence, strict: strictMode });
  } catch (err) {
    if (jsonMode) console.log(JSON.stringify({ error: err.message }, null, 2));
    else console.error(`[slop-audit] Error: ${err.message}`);
    return 2;
  }

  if (jsonMode) {
    const normalized = {
      ...report,
      findings: report.findings.map((f) => ({
        ...f,
        file: path.relative(process.cwd(), f.file).replace(/\\/g, "/"),
        waiver: f.waiver ? { ...f.waiver, file: path.relative(process.cwd(), f.waiver.file).replace(/\\/g, "/") } : undefined
      }))
    };
    console.log(JSON.stringify(normalized, null, 2));
  } else if (gateMode) {
    console.log(formatDirectionReport(report, process.cwd()));
  } else {
    console.log("==================================================================");
    console.log(` UNPROMPTED // DIRECTION AUDIT (domain: ${report.domain})`);
    console.log("==================================================================");
    console.log(
      ` Files scanned : ${report.filesScanned}\n` +
      ` Craft Score   : ${report.score} / 100 (Grade ${report.grade})\n` +
      ` Diagnostics   : ${report.errors} error(s), ${report.warnings} warning(s)\n` +
      ` Automated     : ${Object.values(report.autoStatuses).filter((s) => s.status === "PASS").length}/${AUTO_CHECKS.length} PASS\n` +
      ` Evidence      : ${Object.values(report.evidenceStatuses).filter((s) => s.status === "PASS" || s.status === "N/A").length}/${EVIDENCE_CHECKS.length} verified\n` +
      ` Verdict       : ${report.verdict}`
    );
    console.log("------------------------------------------------------------------");

    if (report.findings.length === 0) {
      console.log(" PASS — Zero AI slop patterns detected. Evidence checks still require proof.");
    } else {
      for (const f of report.findings) {
        const rel = path.relative(process.cwd(), f.file).replace(/\\/g, "/");
        const autoLabel = f.auto ? "auto" : f.evidenceAssist ? "evidence assist" : "manual";
        console.log(` [${f.severity}] ${f.ruleId} ${f.scannerId} (${autoLabel})  ${rel}:${f.line}${f.waived ? " [WAIVED]" : ""}`);
        console.log(`   Why : ${f.message}`);
        console.log(`   Fix : ${f.suggestion}\n`);
      }
    }
    console.log("==================================================================");
  }

  if (gateMode) {
    return report.verdict === "PASS" ? 0 : 1;
  }
  const shouldFail = report.errors > 0 || (strictMode && report.warnings > 0);
  return shouldFail ? 1 : 0;
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  process.exit(runAuditCli(process.argv.slice(2)));
}
