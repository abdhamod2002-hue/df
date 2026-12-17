#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

export const TELEGRAM_RULES = [
  { id: "TG-01", severity: "ERROR", title: "callback_data over 64 bytes", hint: "Keep the payload under 48 bytes: ns:action:id.", domain: "keyboard" },
  { id: "TG-02", severity: "ERROR", title: "callback_data carries user text", hint: "Put ids in callback_data and labels in the message.", domain: "keyboard" },
  { id: "TG-03", severity: "ERROR", title: "callback never answered", hint: "Call answerCallbackQuery before any await.", domain: "keyboard" },
  { id: "TG-04", severity: "WARN", title: "keyboard row wider than three", hint: "Three buttons per row; pair related choices only.", domain: "keyboard" },
  { id: "TG-05", severity: "WARN", title: "keyboard exceeds twelve buttons", hint: "Paginate at twelve buttons and clamp the cursor.", domain: "keyboard" },
  { id: "TG-06", severity: "ERROR", title: "non-HTTPS URL button", hint: "Telegram rejects http:// buttons; use https://.", domain: "keyboard" },
  { id: "TG-07", severity: "ERROR", title: "bot token exposed", hint: "Read the token from the server environment; never ship it to a client.", domain: "security" },
  { id: "TG-08", severity: "WARN", title: "webhook without secret_token", hint: "Set secret_token and verify the secret header.", domain: "security" },
  { id: "TG-09", severity: "WARN", title: "Mini App never calls ready()", hint: "Call WebApp.ready() and expand() on boot.", domain: "miniapp" },
  { id: "TG-10", severity: "WARN", title: "Mini App hardcodes colors", hint: "Map themeParams into CSS variables.", domain: "miniapp" },
  { id: "TG-11", severity: "WARN", title: "Mini App ignores safe area", hint: "Use env(safe-area-inset-bottom) and contentSafeAreaInset.", domain: "miniapp" },
  { id: "TG-12", severity: "ERROR", title: "initData trusted without HMAC", hint: "Verify HMAC-SHA256 with WebAppData and check auth_date.", domain: "security" },
  { id: "TG-13", severity: "WARN", title: "MainButton without busy guard", hint: "Disable and showProgress while submitting.", domain: "miniapp" },
  { id: "TG-14", severity: "ERROR", title: "invoice without pre-checkout answer", hint: "Answer pre_checkout_query within 10 seconds on every path.", domain: "payments" },
  { id: "TG-15", severity: "WARN", title: "payment not idempotent", hint: "Key the payment on telegram_payment_charge_id.", domain: "payments" },
  { id: "TG-16", severity: "WARN", title: "rich draft stream unthrottled", hint: "Throttle sendRichMessageDraft to 250-500 ms.", domain: "rich" },
  { id: "TG-17", severity: "WARN", title: "rich message without fallback", hint: "Branch on isVersionAtLeast(\"10.3\") and send HTML otherwise.", domain: "rich" },
  { id: "TG-18", severity: "ERROR", title: "parse_mode with raw interpolation", hint: "Escape user text or use entities before parse_mode.", domain: "rich" },
  { id: "TG-19", severity: "WARN", title: "navigation deletes and resends", hint: "Edit the message; delete only for moderation.", domain: "keyboard" },
  { id: "TG-20", severity: "WARN", title: "broadcast loop without delay", hint: "Sleep between sends and handle 429 retry_after.", domain: "payments" }
];

export const SPEC_RULES = [
  { id: "SB-01", severity: "WARN", title: "callback namespace missing from BOT.md", hint: "Register the namespace in the BOT.md callback table.", domain: "spec" },
  { id: "SB-02", severity: "WARN", title: "BOT.md button never used in code", hint: "Wire the handler or remove the row from BOT.md.", domain: "spec" },
  { id: "SB-03", severity: "WARN", title: "BOT.md namespace has no button", hint: "Every registered namespace needs at least one keyboard row.", domain: "spec" }
];

const RULE_BY_ID = new Map([...TELEGRAM_RULES, ...SPEC_RULES].map((rule) => [rule.id, rule]));
const TEXT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".html", ".css", ".vue", ".svelte"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "coverage", ".venv", "venv", "__pycache__"]);

export const BOT_MD_TEMPLATE = `# <Bot name> — BOT.md

## 1. Product
- One job: <the single outcome the bot delivers>
- Success metric: <what number proves it worked>
- Non-goal: <what this bot refuses to become>

## 2. Roles
| Role | Can | Cannot |
|---|---|---|
| Visitor | browse, start checkout | see other orders |
| Customer | pay, reschedule, cancel | refund |
| Admin | refund, broadcast, inspect | impersonate |

## 3. Command surface
| Command | Description (<120 chars) | Roles |
|---|---|---|
| /start | Open the main menu and the primary action | all |
| /help | Show navigation and support contact | all |

## 4. Screen inventory
| Screen | Job | Entry | Exit | States |
|---|---|---|---|---|
| Menu | Route to one of three actions | /start, Home | any action | loading, error |

## 5. Keyboard map
| Screen | Row | Label | callback_data | Bytes |
|---|---|---|---|---|
| Menu | 1 | Browse | menu:browse | 11 |

## 6. Callback namespace
| Namespace | Actions | Payload |
|---|---|---|
| menu | open, help | none |

## 7. State machine
idle -> menu -> item -> checkout -> (paid | failed) -> menu

## 8. Data model
- user(telegram_id pk, locale, created_at)

## 9. Failure modes
| Failure | Screen copy | Recovery |
|---|---|---|
| Stale button | "That screen expired. Reopen from the menu." | Home |

## 10. Rich content
| Where | Blocks | Fallback |
|---|---|---|
| Receipt | section heading, table, footer | HTML sendMessage |

## 11. Mini App (if any)
- Launch: inline button with web_app url, HTTPS only
- Auth: initData HMAC verified server-side, auth_date < 24h
- Theme: CSS variables from themeParams
- Primary action: MainButton, disabled while submitting

## 12. Monetization
- Product, price in XTR, refund policy, where the charge id is stored

## 13. Evidence
- Keyboard matrix screenshots at 320/768/1440
- Callback table exported and byte-checked
- Audit output pasted
`;

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

function lineAt(starts, offset) {
  let low = 0;
  let high = starts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (starts[mid] <= offset) low = mid + 1;
    else high = mid - 1;
  }
  return Math.max(1, low);
}

function byteLength(value) {
  return Buffer.byteLength(value, "utf8");
}

function walk(target, acc) {
  let stat;
  try {
    stat = fs.statSync(target);
  } catch {
    return;
  }
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
      walk(path.join(target, entry.name), acc);
    }
    return;
  }
  if (!stat.isFile()) return;
  if (!TEXT_EXTENSIONS.has(path.extname(target).toLowerCase())) return;
  acc.push(target);
}

function parseKeyboard(text, index, starts) {
  let cursor = text.indexOf("[", index);
  if (cursor === -1) return null;
  let depth = 0;
  let rowButtons = 0;
  const rows = [];
  const line = lineAt(starts, index);
  for (; cursor < text.length; cursor += 1) {
    const ch = text[cursor];
    if (ch === "[") {
      depth += 1;
      if (depth === 2) rowButtons = 0;
      continue;
    }
    if (ch === "]") {
      if (depth === 2) rows.push(rowButtons);
      depth -= 1;
      if (depth <= 0) break;
      continue;
    }
    if (ch === "$" && text[cursor + 1] === "{") {
      cursor += 1;
      continue;
    }
    if (ch === "{" && depth === 2) rowButtons += 1;
  }
  const total = rows.reduce((sum, count) => sum + count, 0);
  return { rows, total, line };
}

function readTargets(targets) {
  const files = [];
  for (const target of targets) walk(target, files);
  const unique = [...new Set(files.map((file) => path.resolve(file)))];
  return unique;
}

function lineOfMatch(text, starts, regex) {
  const match = regex.exec(text);
  return match ? lineAt(starts, match.index) : null;
}

function isMiniApp(text) {
  return /Telegram\.WebApp|window\.Telegram|WebApp\.|@telegram-apps/.test(text);
}

function isClientFile(rel) {
  return /(^|\/)(public|client|web|static|www|frontend|miniapp)(\/|$)/i.test(rel) || /\.html?$/i.test(rel);
}

export const BOT_MD_REQUIRED = [
  "Product",
  "Roles",
  "Command surface",
  "Screen inventory",
  "Keyboard map",
  "Callback namespace",
  "State machine",
  "Data model",
  "Failure modes",
  "Rich content",
  "Mini App",
  "Monetization",
  "Evidence"
];

function botSections(text) {
  const sections = new Map();
  let current = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      const name = heading[1].replace(/^\d+\.\s*/, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      current = { name, line: index + 1, body: [] };
      sections.set(name.toLowerCase(), current);
      return;
    }
    if (current) current.body.push({ text: line, line: index + 1 });
  });
  return sections;
}

function botRows(body) {
  return body
    .filter((entry) => entry.text.trim().startsWith("|"))
    .map((entry) => {
      const raw = entry.text.trim();
      const cells = raw.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
      return { cells, line: entry.line, separator: /^\|?[\s:|-]+\|?$/.test(raw) };
    })
    .filter((row) => !row.separator);
}

export function specIndex(specText) {
  const sections = botSections(specText);
  const registry = new Set();
  const buttons = new Set();
  for (const row of botRows(sections.get("callback namespace")?.body ?? []).slice(1)) {
    const namespace = (row.cells[0] ?? "").toLowerCase();
    if (namespace) registry.add(namespace);
  }
  for (const row of botRows(sections.get("keyboard map")?.body ?? []).slice(1)) {
    const data = row.cells[3] ?? "";
    if (data) buttons.add(data);
  }
  const mapped = new Set([...buttons].map((button) => button.split(":")[0].toLowerCase()));
  const namespaces = new Set([...registry, ...mapped]);
  return { registry, buttons, mapped, namespaces };
}

export function validateBotMd(text) {
  const sections = botSections(text);
  const issues = [];
  const add = (code, message, fix, line) => issues.push({ code, severity: "ERROR", message, fix, line: line ?? null });

  const get = (name) => sections.get(name.toLowerCase()) ?? { body: [], line: null };
  const rows = (name) => botRows(get(name).body);
  const bodyText = (name) => get(name).body.map((entry) => entry.text).join("\n");

  for (const name of BOT_MD_REQUIRED) {
    if (!sections.has(name.toLowerCase())) {
      add("BV-01", `Missing section: ${name}.`, "Add the section from the BOT.md template.", null);
    }
  }

  if (/<[^>\n]{1,80}>/.test(text)) {
    add("BV-11", "The document still contains <...> placeholders.", "Replace every placeholder with a decision.", null);
  }

  const commandRows = rows("Command surface").slice(1);
  if (commandRows.length === 0) {
    add("BV-02", "Command surface is empty.", "List at most seven commands with descriptions and roles.", get("Command surface").line);
  } else if (commandRows.length > 7) {
    add("BV-02", `Command surface has ${commandRows.length} commands.`, "Cap the surface at seven commands.", get("Command surface").line);
  }
  for (const row of commandRows) {
    if (!/^\/[a-z0-9_]+$/i.test(row.cells[0] ?? "")) {
      add("BV-03", `Command "${row.cells[0] ?? ""}" is not a slash command.`, "Commands start with / and use lowercase letters.", row.line);
    }
    if ((row.cells[1] ?? "").length > 120) {
      add("BV-03", `Description for ${row.cells[0] ?? "a command"} exceeds 120 characters.`, "Shorten the description; it is the public API.", row.line);
    }
    if (!row.cells[2]) {
      add("BV-03", `Command ${row.cells[0] ?? ""} has no role.`, "State which roles can run it.", row.line);
    }
  }

  const screenRows = rows("Screen inventory").slice(1);
  if (screenRows.length === 0) {
    add("BV-04", "Screen inventory is empty.", "Every screen needs a job, entry, exit, and states.", get("Screen inventory").line);
  }
  for (const row of screenRows) {
    if (row.cells.length < 5) {
      add("BV-04", `Screen ${row.cells[0] ?? "row"} needs five columns.`, "Use Job, Entry, Exit, and States.", row.line);
    }
  }
  const stateCells = screenRows.map((row) => (row.cells[4] ?? "").toLowerCase()).join(" ");
  if (screenRows.length > 0 && (!stateCells.includes("loading") || !stateCells.includes("error"))) {
    add("BV-04", "Screen states omit loading or error.", "Every screen ships loading, empty, error, and success states.", get("Screen inventory").line);
  }

  const namespaces = new Set(rows("Callback namespace").slice(1).map((row) => (row.cells[0] ?? "").toLowerCase()));
  const keyboardRows = rows("Keyboard map").slice(1);
  if (keyboardRows.length === 0) {
    add("BV-05", "Keyboard map is empty.", "Allocate every callback_data before writing handlers.", get("Keyboard map").line);
  }
  for (const row of keyboardRows) {
    if (row.cells.length < 5) {
      add("BV-05", `Keyboard row ${row.cells[0] ?? ""} needs five columns.`, "Include Screen, Row, Label, callback_data, and Bytes.", row.line);
    }
    const data = row.cells[3] ?? "";
    if (!data) {
      add("BV-05", `Button ${row.cells[2] ?? ""} has no callback_data.`, "Every button carries a typed payload.", row.line);
      continue;
    }
    if (Buffer.byteLength(data, "utf8") > 48) {
      add("BV-05", `callback_data "${data}" is ${Buffer.byteLength(data, "utf8")} bytes.`, "Keep the payload under 48 bytes.", row.line);
    }
    const namespace = data.split(":")[0].toLowerCase();
    if (!namespaces.has(namespace)) {
      add("BV-06", `Namespace "${namespace}" is not in the callback namespace table.`, "Register the namespace before using it.", row.line);
    }
  }

  if (rows("Failure modes").slice(1).length === 0) {
    add("BV-07", "Failure modes table is empty.", "Name the failure, the copy, and the recovery path.", get("Failure modes").line);
  }

  if (!/\b(unique|primary key|\bpk\b)\b/i.test(bodyText("Data model"))) {
    add("BV-08", "Data model names no unique key.", "Each idempotent handler needs a unique key.", get("Data model").line);
  }

  const miniApp = bodyText("Mini App");
  if (/initData/i.test(miniApp) && !/hmac/i.test(miniApp)) {
    add("BV-09", "Mini App trusts initData without HMAC.", "State that initData is verified with HMAC-SHA256.", get("Mini App").line);
  }

  const money = bodyText("Monetization");
  if (/(xtr|stars?|price|payment)/i.test(money) && !/(charge id|charge_id|refund)/i.test(money)) {
    add("BV-10", "Monetization omits the charge id or refund path.", "Record the charge id and state the refund rule.", get("Monetization").line);
  }

  const evidence = get("Evidence").body.filter((entry) => /^\s*[-*]\s+/.test(entry.text)).length;
  if (evidence < 3) {
    add("BV-12", `Evidence lists ${evidence} item(s).`, "List at least three proofs: keyboard matrix, callback table, audit output.", get("Evidence").line);
  }

  const errors = issues.filter((issue) => issue.severity === "ERROR").length;
  return {
    tool: "unprompted-telegram-botmd",
    valid: errors === 0,
    sectionsFound: sections.size,
    requiredSections: BOT_MD_REQUIRED.length,
    issues,
    errors
  };
}

export function formatBotMdReport(report) {
  const lines = [];
  lines.push("==================================================================");
  lines.push(" UNPROMPTED // BOT.MD VALIDATION");
  lines.push("==================================================================");
  lines.push(` Sections      : ${report.sectionsFound}/${report.requiredSections}`);
  lines.push(` Issues        : ${report.errors}`);
  lines.push(` Verdict       : ${report.valid ? "PASS" : "BLOCK"}`);
  lines.push("------------------------------------------------------------------");
  if (report.issues.length === 0) {
    lines.push(" PASS — The spec is complete enough to build from.");
  } else {
    for (const issue of report.issues) {
      const where = issue.line ? `:${issue.line}` : "";
      lines.push(` ${issue.code} ${issue.message}${where}`);
      lines.push(`   fix: ${issue.fix}`);
    }
  }
  lines.push("------------------------------------------------------------------");
  return lines.join("\n");
}

export function renderBotMdBrief({ name, job, metric, nonGoal }) {
  return BOT_MD_TEMPLATE
    .replace("<Bot name>", name || "Untitled bot")
    .replace("<the single outcome the bot delivers>", job || "Not decided")
    .replace("<what number proves it worked>", metric || "Not decided")
    .replace("<what this bot refuses to become>", nonGoal || "Not decided");
}

export async function runTelegramAskCli(argv = []) {
  const initIndex = argv.indexOf("--init");
  const candidate = initIndex !== -1 ? argv[initIndex + 1] : undefined;
  const target = candidate && !candidate.startsWith("--") ? candidate : "BOT.md";
  const resolved = path.resolve(target);
  const force = argv.includes("--force");

  if (fs.existsSync(resolved) && !force) {
    process.stderr.write(`Refusing to overwrite ${target}. Pass --force to replace it.\n`);
    return 2;
  }

  if (!process.stdin.isTTY) {
    process.stderr.write("No TTY for the four questions; writing the static skeleton instead.\n");
    return runTelegramCli(["--init", target, ...(force ? ["--force"] : [])]);
  }

  const shell = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const name = (await shell.question("Bot name: ")).trim();
    const job = (await shell.question("One job (the outcome): ")).trim();
    const metric = (await shell.question("Success metric: ")).trim();
    const nonGoal = (await shell.question("Non-goal: ")).trim();
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, renderBotMdBrief({ name, job, metric, nonGoal }), "utf8");
    process.stdout.write(`Wrote ${toPosix(resolved)}\nFill the tables, then run --validate BOT.md.\n`);
    return 0;
  } finally {
    shell.close();
  }
}

export function auditTelegram(options = {}) {
  const targets = options.targets ?? [];
  const inline = Array.isArray(options.sources) ? options.sources : null;
  const findings = [];

  const sources = inline
    ? inline.map((source) => {
        const text = source.text ?? "";
        return { rel: source.rel ?? source.file ?? "snippet.ts", text, starts: lineIndex(text) };
      })
    : readTargets(targets).map((file) => {
        const text = fs.readFileSync(file, "utf8");
        return { file, rel: toPosix(path.relative(process.cwd(), file)), text, starts: lineIndex(text) };
      });

  if (sources.length === 0) {
    return {
      tool: "unprompted-telegram",
      filesScanned: 0,
      findings: [],
      errors: 0,
      warnings: 0,
      score: 0,
      grade: "F",
      verdict: "EMPTY"
    };
  }

  const corpus = sources.map((source) => source.text).join("\n");
  const seen = new Set();
  const codeCallbacks = [];
  const spec = typeof options.specText === "string" && options.specText.trim() ? specIndex(options.specText) : null;

  function report(source, ruleId, line, detail) {
    const rule = RULE_BY_ID.get(ruleId);
    const key = ruleId.startsWith("SB-") ? `${source.rel}:${ruleId}:${detail}` : `${source.rel}:${ruleId}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({
      ruleId,
      severity: rule.severity,
      domain: rule.domain,
      file: source.rel,
      line: line ?? 1,
      message: detail || rule.title,
      fix: rule.hint
    });
  }

  const corpusHasHmac = /createHmac|hmac\.new|HMAC-SHA256|timingSafeEqual|hmac\.compare_digest/i.test(corpus);
  const corpusHasSecret = /secret_token|secretToken|X-Telegram-Bot-Api-Secret-Token/i.test(corpus);
  const corpusHasPreCheckout = /pre_checkout_query|preCheckoutQuery/i.test(corpus);
  const corpusHasChargeId = /telegram_payment_charge_id|telegramPaymentChargeId|charge_id/i.test(corpus);
  const corpusHasEdit = /editMessageText|edit_message_text/i.test(corpus);
  const corpusHasPagination = /paginat|cursor|page[:_]|offset/i.test(corpus);

  for (const source of sources) {
    const { text, starts, rel } = source;

    const callbackLiteral = /callback_data\s*[:=]\s*(["'`])([^"'`]*)\1/g;
    let match;
    while ((match = callbackLiteral.exec(text)) !== null) {
      codeCallbacks.push({ value: match[2], source, line: lineAt(starts, match.index) });
      if (byteLength(match[2]) > 64) {
        report(source, "TG-01", lineAt(starts, match.index), `callback_data is ${byteLength(match[2])} bytes (limit 64).`);
      }
    }

    const callbackTemplate = /callback_data\s*[:=]\s*`[^`]*\$\{[^}]*\b(user|name|text|label|query|email|phone|message|input)\w*/gi;
    while ((match = callbackTemplate.exec(text)) !== null) {
      report(source, "TG-02", lineAt(starts, match.index), "callback_data interpolates user-supplied text.");
    }
    const pyCallback = /callback_data\s*[:=]\s*f(["'])[^"']*\{[^}]*(user|name|text|label|query|email|phone|message|input)\w*/gi;
    while ((match = pyCallback.exec(text)) !== null) {
      report(source, "TG-02", lineAt(starts, match.index), "callback_data interpolates user-supplied text.");
    }

    const handlesCallbacks = /callback_query|callbackQuery|CallbackQuery/i.test(text);
    const answersCallbacks = /answerCallbackQuery|answer_callback_query/i.test(text);
    if (handlesCallbacks && !answersCallbacks) {
      report(source, "TG-03", lineOfMatch(text, starts, /callback_query|callbackQuery|CallbackQuery/i), "Callback handler has no answerCallbackQuery.");
    }

    const keyboardDecl = /inline_keyboard|inlineKeyboard/gi;
    while ((match = keyboardDecl.exec(text)) !== null) {
      const metrics = parseKeyboard(text, match.index, starts);
      if (!metrics) continue;
      const widest = Math.max(0, ...metrics.rows);
      if (widest > 3) {
        report(source, "TG-04", metrics.line, `Keyboard row holds ${widest} buttons (max 3).`);
      }
      if (metrics.total > 12 && !corpusHasPagination) {
        report(source, "TG-05", metrics.line, `Keyboard holds ${metrics.total} buttons without pagination.`);
      }
    }

    const httpUrl = /url\s*[:=]\s*(["'`])http:\/\//g;
    while ((match = httpUrl.exec(text)) !== null) {
      report(source, "TG-06", lineAt(starts, match.index), "URL button uses http://.");
    }

    const tokenLiteral = /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g;
    while ((match = tokenLiteral.exec(text)) !== null) {
      report(source, "TG-07", lineAt(starts, match.index), "Bot token literal found in source.");
    }
    if (isClientFile(rel) && /\b(bot_token|BOT_TOKEN|TELEGRAM_BOT_TOKEN)\b/.test(text)) {
      report(source, "TG-07", lineOfMatch(text, starts, /\b(bot_token|BOT_TOKEN|TELEGRAM_BOT_TOKEN)\b/), "Client code references the bot token.");
    }

    if (/setWebhook|set_webhook/i.test(text) && !corpusHasSecret) {
      report(source, "TG-08", lineOfMatch(text, starts, /setWebhook|set_webhook/i), "Webhook registered without secret_token.");
    }

    const miniApp = isMiniApp(text);
    if (miniApp && !/\.ready\s*\(|ready\s*\(\s*\)/.test(text)) {
      report(source, "TG-09", lineOfMatch(text, starts, /WebApp|initData/i), "Mini App never calls WebApp.ready().");
    }
    if (miniApp && /(background|background-color|color)\s*:\s*#[0-9a-f]{3,8}/i.test(text) && !/--tg-theme|themeParams/.test(text)) {
      report(source, "TG-10", lineOfMatch(text, starts, /(background|color)\s*:\s*#/i), "Colors hardcoded instead of themeParams.");
    }
    if (miniApp && !/safe-area-inset|safeAreaInset|contentSafeAreaInset/.test(text)) {
      report(source, "TG-11", lineOfMatch(text, starts, /<body|<main|WebApp|initData/i), "No safe-area handling in the Mini App.");
    }

    if (/initData/.test(text) && /fetch\s*\(|axios|XMLHttpRequest|sendBeacon/.test(text) && !corpusHasHmac) {
      report(source, "TG-12", lineOfMatch(text, starts, /initData/), "initData is sent without server-side HMAC verification.");
    }

    if (/MainButton/.test(text) && /\.show\s*\(|show\s*\(/.test(text) && !/disable\s*\(|showProgress/.test(text)) {
      report(source, "TG-13", lineOfMatch(text, starts, /MainButton/), "MainButton submit has no disable/progress guard.");
    }

    if (/sendInvoice|createInvoiceLink|send_invoice|create_invoice_link/i.test(text) && !corpusHasPreCheckout) {
      report(source, "TG-14", lineOfMatch(text, starts, /sendInvoice|createInvoiceLink|send_invoice|create_invoice_link/i), "Invoice flow without a pre_checkout_query answer.");
    }

    if (/successful_payment|successfulPayment/i.test(text) && !corpusHasChargeId) {
      report(source, "TG-15", lineOfMatch(text, starts, /successful_payment|successfulPayment/i), "Payment handled without a charge id.");
    }

    if (/sendRichMessageDraft/.test(text) && /\b(for|while)\b/.test(text) && !/setTimeout|sleep|delay|throttle/i.test(text)) {
      report(source, "TG-16", lineOfMatch(text, starts, /sendRichMessageDraft/), "Rich draft stream has no throttle.");
    }

    if (/sendRichMessage\b/.test(text) && !/isVersionAtLeast|10\.3|RichMessageFallback|richFallback/.test(text)) {
      report(source, "TG-17", lineOfMatch(text, starts, /sendRichMessage\b/), "Rich message has no pre-10.3 fallback.");
    }

    if (/parse_mode/i.test(text)) {
      const lines = text.split(/\r?\n/);
      for (let index = 0; index < lines.length; index += 1) {
        if (!/parse_mode/i.test(lines[index])) continue;
        const window = lines.slice(Math.max(0, index - 1), index + 2).join("\n");
        if (/\$\{[^}]+\}/.test(window) || /\+\s*(?:user|name|text|query|input)\w*/i.test(window)) {
          report(source, "TG-18", index + 1, "parse_mode receives interpolated text.");
          break;
        }
      }
    }

    if (/deleteMessage|delete_message/i.test(text) && /sendMessage|send_message/i.test(text) && !corpusHasEdit) {
      report(source, "TG-19", lineOfMatch(text, starts, /deleteMessage|delete_message/i), "Navigation deletes and resends instead of editing.");
    }

    const loopSend = /(for|while)\b[\s\S]{0,400}?sendMessage/.exec(text);
    if (loopSend && !/sleep|delay|setTimeout|retry_after|429/i.test(loopSend[0])) {
      report(source, "TG-20", lineAt(starts, loopSend.index), "Broadcast loop has no delay or 429 handling.");
    }
  }

  let specSummary = null;
  if (spec) {
    const usedValues = new Set(codeCallbacks.map((entry) => entry.value));
    for (const entry of codeCallbacks) {
      const namespace = entry.value.split(":")[0].toLowerCase();
      if (!spec.namespaces.has(namespace)) {
        report(entry.source, "SB-01", entry.line, `callback_data "${entry.value}" uses namespace "${namespace}" that BOT.md does not register.`);
      }
    }
    const anchor = sources[0];
    for (const button of spec.buttons) {
      if (!usedValues.has(button)) {
        report(anchor, "SB-02", 1, `BOT.md registers "${button}" but no handler callback_data uses it.`);
      }
    }
    for (const namespace of spec.registry) {
      if (!spec.mapped.has(namespace)) {
        report(anchor, "SB-03", 1, `Namespace "${namespace}" is registered but has no keyboard row.`);
      }
    }
    specSummary = {
      namespaces: spec.namespaces.size,
      buttons: spec.buttons.size,
      drift: findings.filter((finding) => finding.ruleId.startsWith("SB-")).length
    };
  }

  const errors = findings.filter((finding) => finding.severity === "ERROR").length;
  const warnings = findings.filter((finding) => finding.severity === "WARN").length;
  const score = Math.max(0, 100 - errors * 10 - warnings * 4);
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : score >= 60 ? "D" : "F";
  const verdict = errors > 0 ? "BLOCK" : warnings > 0 ? "REVIEW" : "PASS";

  return {
    tool: "unprompted-telegram",
    filesScanned: sources.length,
    spec: specSummary,
    findings: findings.sort((a, b) => a.ruleId.localeCompare(b.ruleId) || a.file.localeCompare(b.file)),
    errors,
    warnings,
    score,
    grade,
    verdict
  };
}

export function formatTelegramReport(report) {
  const lines = [];
  lines.push("==================================================================");
  lines.push(" UNPROMPTED // TELEGRAM BOT AUDIT");
  lines.push("==================================================================");
  lines.push(` Files scanned : ${report.filesScanned}`);
  if (report.spec) {
    lines.push(` Spec          : BOT.md · ${report.spec.namespaces} namespace(s) · ${report.spec.buttons} button(s) · ${report.spec.drift} drift`);
  }
  lines.push(` Rules         : TG ${TELEGRAM_RULES.length}/${TELEGRAM_RULES.length} evaluated`);
  lines.push(` Findings      : ${report.errors} error(s), ${report.warnings} warning(s)`);
  lines.push(` Bot Score     : ${report.score} / 100 (Grade ${report.grade})`);
  lines.push(` Verdict       : ${report.verdict}`);
  lines.push("------------------------------------------------------------------");
  if (report.findings.length === 0) {
    lines.push(" PASS — No Telegram bot defects detected.");
  } else {
    for (const finding of report.findings) {
      lines.push(` ${finding.ruleId} ${finding.severity}  ${finding.file}:${finding.line}`);
      lines.push(`   ${finding.message}`);
      lines.push(`   fix: ${finding.fix}`);
    }
  }
  lines.push("------------------------------------------------------------------");
  return lines.join("\n");
}

const USAGE = `unprompted telegram — audit Telegram bot and Mini App sources

Usage:
  telegram-audit.mjs <files-or-dirs...> [--json] [--strict] [--spec BOT.md]
  telegram-audit.mjs --validate <BOT.md>
  telegram-audit.mjs --init [path] [--force]
  telegram-audit.mjs --help

Options:
  --json      print the report as JSON
  --strict    treat warnings as failures (exit 1)
  --spec      cross-check callback_data against a BOT.md keyboard map
  --validate  check a BOT.md spec against the Bot Direction Protocol
  --init      write a BOT.md skeleton (default: ./BOT.md)
  --force     overwrite an existing BOT.md with --init
  --help      show this message

Exit codes:
  0  no findings (or warnings only without --strict)
  1  errors, or warnings with --strict
  2  bad input
`;

export function runTelegramCli(argv = []) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USAGE);
    return 0;
  }

  const strict = argv.includes("--strict");
  const json = argv.includes("--json");

  const specArg = argv.indexOf("--spec");
  let specText;
  if (specArg !== -1) {
    const specPath = argv[specArg + 1];
    if (!specPath || specPath.startsWith("--") || !fs.existsSync(specPath)) {
      process.stderr.write("--spec needs a readable BOT.md path.\n");
      return 2;
    }
    specText = fs.readFileSync(specPath, "utf8");
  }

  const validateIndex = argv.indexOf("--validate");
  if (validateIndex !== -1) {
    const candidate = argv[validateIndex + 1];
    if (!candidate || candidate.startsWith("--")) {
      process.stderr.write(USAGE);
      return 2;
    }
    const resolved = path.resolve(candidate);
    if (!fs.existsSync(resolved)) {
      process.stderr.write(`Cannot read ${candidate}.\n`);
      return 2;
    }
    const report = validateBotMd(fs.readFileSync(resolved, "utf8"));
    if (json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(`${formatBotMdReport(report)}\n`);
    }
    return report.valid ? 0 : 1;
  }

  const initIndex = argv.indexOf("--init");
  if (initIndex !== -1) {
    if (argv.includes("--ask")) {
      process.stderr.write("--ask needs the unprompted CLI; writing the static skeleton.\n");
    }
    const force = argv.includes("--force");
    const candidate = argv[initIndex + 1];
    const target = candidate && !candidate.startsWith("--") ? candidate : "BOT.md";
    const resolved = path.resolve(target);
    if (fs.existsSync(resolved) && !force) {
      process.stderr.write(`Refusing to overwrite ${target}. Pass --force to replace it.\n`);
      return 2;
    }
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, BOT_MD_TEMPLATE, "utf8");
    process.stdout.write(`Wrote ${toPosix(resolved)}\n`);
    return 0;
  }

  const withValue = new Set(["--spec", "--validate", "--init"]);
  const targets = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (withValue.has(arg)) {
      index += 1;
      continue;
    }
    if (!arg.startsWith("--")) targets.push(arg);
  }

  if (targets.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }

  const report = auditTelegram({ targets, specText });
  if (report.verdict === "EMPTY") {
    process.stderr.write("No scan-able files found in the given targets.\n");
    return 2;
  }

  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(`${formatTelegramReport(report)}\n`);
  }

  if (report.errors > 0) return 1;
  if (strict && report.warnings > 0) return 1;
  return 0;
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  process.exitCode = runTelegramCli(process.argv.slice(2));
}
