import { groupedChecks } from "./groups.js";
import { escapeHtml, renderDocument } from "./html.js";

const STORE_LABEL = {
  chrome: "Chrome Web Store",
  apple: "App Store",
  google: "Google Play",
  firefox: "Firefox Add-ons",
  samsung: "Samsung Galaxy Store",
  macos: "macOS notarization",
  amazon: "Amazon Appstore",
  microsoft: "Microsoft Store",
  vscode: "VS Code Marketplace",
  shopify: "Shopify App Store",
  safari: "Safari web extensions",
  ship: "Every store",
};

export function attestCommand(bin, target, item, result = "pass") {
  const by = item.attest_by || "agent";
  return `${bin} ${quote(target)} --attest ${item.id} --result ${result} --by ${by} --evidence "..."`;
}

function quote(value) {
  const text = String(value);
  if (/[\s"']/.test(text)) return `'${text.replaceAll("'", "'\\''")}'`;
  return text;
}

function needsAttest(item) {
  if (item.status === "open") return true;
  return item.status === "fail" && item.overridable;
}

export function decorate(report, bin, target) {
  return {
    ...report,
    items: report.items.map((item) => ({
      ...item,
      attest: needsAttest(item) ? attestCommand(bin, target, item) : "",
    })),
  };
}

export function renderText(report, { verbose = false } = {}) {
  const lines = [
    `pre-submit ${report.version}`,
    `target: ${report.target}`,
    `stores: ${report.stores.length ? report.stores.join(", ") : "none"}`,
    `verdict: ${report.verdict}`,
    "",
  ];
  if (report.verdict === "NOT_CHECKED") {
    lines.push("No Chrome, Firefox, or Safari extension, iOS app, Android app, macOS app, Windows app, Shopify app, or VS Code extension was found in that folder.");
    lines.push("Point the command at the project, or pass --store chrome, apple, google, firefox, samsung, macos, amazon, microsoft, shopify, vscode, or safari.");
    return lines.join("\n");
  }

  const show = (heading, items) => {
    if (items.length === 0) return;
    lines.push(heading);
    for (const item of items) {
      const code = item.review_code ? ` (${item.review_code})` : "";
      lines.push(`[${item.status}] ${item.id}  ${item.title}${code}`);
      if (item.detail) lines.push(indent(item.detail));
      if (item.evidence) lines.push(indent(`evidence: ${item.evidence}`));
      if (item.status === "open" && item.do[0]) lines.push(indent(item.do[0]));
      if (item.attest) lines.push(indent(item.attest));
    }
    lines.push("");
  };

  show("BLOCKERS", report.items.filter((item) => item.severity === "blocker" && item.status === "fail"));
  show("NEEDS EVIDENCE", report.items.filter((item) => item.severity === "blocker" && item.status === "open"));
  show("WARNINGS", report.warnings);
  if (verbose) show("PASSED", report.items.filter((item) => item.status === "pass"));

  const { counts } = report;
  lines.push(`${counts.fail} failing blockers, ${counts.open} open blockers, ${counts.warn} warnings, ${counts.pass} passed.`);
  lines.push("A clear checklist is not store approval.");
  return lines.join("\n");
}

function indent(text) {
  return text.split("\n").map((line) => `       ${line}`).join("\n");
}

export function renderReportHtml(report) {
  const blocks = report.items
    .filter((item) => item.status === "fail" || item.status === "open")
    .map((item) => {
      const steps = item.do.map((step) => `<li>${escapeHtml(step)}</li>`).join("");
      return `<article>
<h3 class="${escapeHtml(item.status)}">${escapeHtml(item.status)} · ${escapeHtml(item.title)}</h3>
<p class="id">${escapeHtml(item.id)}${item.review_code ? ` · ${escapeHtml(item.review_code)}` : ""}</p>
<p>${escapeHtml(item.why)}</p>
${item.detail ? `<p>${escapeHtml(item.detail)}</p>` : ""}
<ol>${steps}</ol>
</article>`;
    })
    .join("\n");
  const body = `<p class="verdict ${escapeHtml(report.verdict)}">${escapeHtml(report.verdict)}</p>
<p class="muted">${escapeHtml(report.target)}</p>
<p>${report.counts.fail} failing blockers, ${report.counts.open} open blockers, ${report.counts.warn} warnings, ${report.counts.pass} passed.</p>
<p>A clear checklist is not store approval.</p>
${blocks || "<p>Nothing is open.</p>"}`;
  return renderDocument("Submission check", report.version, body);
}

export function renderCatalogPage(version) {
  let body = `<p>Install one platform skill, or <code>pre-submit</code> for every store. The scanner enforces this list. A clear run means this checklist is done. The store can still reject the submission.</p>`;
  for (const store of ["chrome", "firefox", "microsoft", "apple", "google", "samsung", "macos", "amazon", "shopify", "vscode", "safari", "ship"]) {
    body += `<h2>${STORE_LABEL[store]}</h2>`;
    for (const group of groupedChecks(store)) {
      body += `<h3>${escapeHtml(group.name)}</h3>`;
      for (const check of group.checks) {
        const code = check.review_code ? ` · ${escapeHtml(check.review_code)}` : "";
        body += `<article><h3>${escapeHtml(check.title)}</h3><p class="id">${escapeHtml(check.id)}${code}</p><p>${escapeHtml(check.why)}</p></article>`;
      }
    }
  }
  return renderDocument("Submission checklist", version, body);
}
