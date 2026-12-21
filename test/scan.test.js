import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, cp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { recordAttestation } from "../src/attest.js";
import { checks, validateCatalog } from "../src/catalog.js";
import { autoIds } from "../src/auto.js";
import { pageCss, renderDocument } from "../src/html.js";
import { renderCatalogPage, renderReportHtml } from "../src/report.js";
import { scan } from "../src/run.js";
import { readVersion } from "../src/version.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = (name) => path.join(root, "test", "fixtures", name);
const bin = path.join(root, "bin", "pre-submit.mjs");

function status(report, id) {
  return report.items.find((item) => item.id === id)?.status;
}

function evidenceFor(item) {
  const parts = ["Checked this build before submission and recorded the result"];
  for (const token of item.evidence_includes) parts.push(token);
  if (item.evidence_includes_any[0]) parts.push(item.evidence_includes_any[0]);
  return parts.join(". ");
}

test("catalog ids are unique and every auto check exists", () => {
  const errors = validateCatalog(checks, autoIds);
  assert.deepEqual(errors, []);
  assert.equal(new Set(checks.map((check) => check.id)).size, checks.length);
});

test("a clean extension passes the automatic checks and stays blocked on open items", async () => {
  const report = await scan(fixture("chrome-good"));
  assert.deepEqual(report.stores, ["chrome"]);
  assert.equal(status(report, "cws.manifest.valid"), "pass");
  assert.equal(status(report, "cws.mv3.remote-code"), "pass");
  assert.equal(status(report, "cws.permissions.unused"), "pass");
  assert.equal(status(report, "cws.metadata.listing"), "pass");
  assert.equal(status(report, "cws.permissions.optional-runtime"), "pass");
  assert.equal(status(report, "cws.permissions.net-request"), "pass");
  assert.equal(status(report, "cws.permissions.sidepanel-offscreen"), "pass");
  assert.equal(report.verdict, "BLOCKED");
  assert.ok(report.counts.open > 0);
});

test("a broken extension fails the store rules the code can see", async () => {
  const report = await scan(fixture("chrome-bad"));
  assert.equal(status(report, "cws.manifest.valid"), "fail");
  assert.equal(status(report, "cws.manifest.files"), "fail");
  assert.match(report.items.find((item) => item.id === "cws.manifest.files").detail, /Background\.js/);
  assert.equal(status(report, "cws.mv3.remote-code"), "fail");
  assert.match(report.items.find((item) => item.id === "cws.mv3.remote-code").detail, /cdn\.example\.com/);
  assert.equal(status(report, "cws.permissions.unused"), "fail");
  assert.equal(status(report, "cws.permissions.broad-host"), "fail");
  assert.equal(status(report, "cws.metadata.listing"), "fail");
  assert.equal(status(report, "cws.code.obfuscated"), "fail");
  assert.equal(status(report, "cws.permissions.optional-runtime"), "fail");
  assert.match(report.items.find((item) => item.id === "cws.permissions.optional-runtime").detail, /geolocation/);
  assert.equal(status(report, "cws.permissions.net-request"), "fail");
  assert.match(report.items.find((item) => item.id === "cws.permissions.net-request").detail, /webRequestBlocking/);
  assert.equal(status(report, "cws.permissions.sidepanel-offscreen"), "fail");
  assert.match(report.items.find((item) => item.id === "cws.permissions.sidepanel-offscreen").detail, /side_panel\.default_path/);
  assert.equal(report.verdict, "BLOCKED");
});

test("an attestation cannot clear remote code", async () => {
  const check = checks.find((item) => item.id === "cws.mv3.remote-code");
  const recorded = await recordAttestation(fixture("chrome-bad"), check, {
    result: "pass",
    by: "agent",
    evidence: "I looked and the remote script is fine for review.",
  });
  assert.equal(recorded.ok, false);
  const dir = await mkdtemp(path.join(tmpdir(), "pre-submit-"));
  await cp(fixture("chrome-bad"), dir, { recursive: true });
  const forced = path.join(dir, ".pre-submit");
  await import("node:fs/promises").then(({ mkdir, writeFile }) => mkdir(forced, { recursive: true }).then(() => writeFile(
    path.join(forced, "attestations.json"),
    JSON.stringify({ version: 1, items: { "cws.mv3.remote-code": { result: "pass", evidence: "trying to skip the remote script anyway", by: "agent", at: "2026-12-20T00:00:00.000Z" } } }),
  )));
  const report = await scan(dir);
  assert.equal(status(report, "cws.mv3.remote-code"), "fail");
  await rm(dir, { recursive: true, force: true });
});

test("answering the open blockers clears a good extension", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pre-submit-"));
  await cp(fixture("chrome-good"), dir, { recursive: true });
  for (let i = 0; i < 40; i += 1) {
    const report = await scan(dir);
    const item = report.items.find((entry) => entry.severity === "blocker" && (entry.status === "open" || (entry.status === "fail" && entry.overridable)));
    if (!item) {
      assert.equal(report.verdict, "CLEAR");
      break;
    }
    const check = checks.find((entry) => entry.id === item.id);
    const recorded = await recordAttestation(dir, check, {
      result: "pass",
      by: item.attest_by,
      evidence: evidenceFor(item),
    });
    assert.equal(recorded.ok, true, recorded.error);
    if (i === 39) assert.fail("attestations did not clear the checklist");
  }
  await rm(dir, { recursive: true, force: true });
});

test("apple purpose strings, privacy manifest, and UIWebView", async () => {
  const bad = await scan(fixture("apple-bad"));
  assert.equal(status(bad, "apple.privacy.usage"), "fail");
  assert.equal(status(bad, "apple.privacy.manifest"), "fail");
  assert.equal(status(bad, "apple.binary.uiwebview"), "fail");
  assert.equal(status(bad, "apple.privacy.encryption"), "fail");
  assert.equal(status(bad, "apple.review.localhost"), "fail");
  assert.equal(status(bad, "apple.metadata.placeholder"), "fail");

  const good = await scan(fixture("apple-good"));
  assert.equal(status(good, "apple.privacy.usage"), "pass");
  assert.equal(status(good, "apple.privacy.manifest"), "pass");
  assert.equal(status(good, "apple.binary.uiwebview"), "pass");
  assert.equal(status(good, "apple.privacy.encryption"), "pass");
  assert.equal(status(good, "apple.review.localhost"), "pass");
});

test("play target API, debuggable release, billing, and abi", async () => {
  const bad = await scan(fixture("play-bad"));
  assert.equal(status(bad, "play.target.api"), "fail");
  assert.equal(status(bad, "play.release.debuggable"), "fail");
  assert.equal(status(bad, "play.abi.64bit"), "fail");
  assert.equal(status(bad, "play.permissions.restricted"), "fail");
  assert.equal(status(bad, "play.billing.library"), "fail");
  assert.equal(status(bad, "play.backup.sensitive"), "fail");
  assert.equal(status(bad, "play.data.encryption-transit"), "fail");
  assert.match(bad.items.find((item) => item.id === "play.data.encryption-transit").detail, /usesCleartextTraffic/);
  assert.equal(status(bad, "play.data.permission-signals"), "fail");
  assert.match(bad.items.find((item) => item.id === "play.data.permission-signals").detail, /precise location/);

  const good = await scan(fixture("play-good"));
  assert.equal(status(good, "play.target.api"), "pass");
  assert.equal(status(good, "play.release.debuggable"), "pass");
  assert.equal(status(good, "play.abi.64bit"), "pass");
  assert.equal(status(good, "play.permissions.restricted"), "pass");
  assert.equal(status(good, "play.billing.library"), "pass");
  assert.equal(status(good, "play.backup.sensitive"), "pass");
  assert.equal(status(good, "play.data.encryption-transit"), "pass");
  assert.equal(status(good, "play.data.permission-signals"), "pass");
});

test("a secret is reported without its full value", async () => {
  const report = await scan(fixture("secret-key"));
  const item = report.items.find((entry) => entry.id === "ship.secrets.clear");
  assert.equal(item.status, "fail");
  assert.match(item.detail, /Stripe secret key/);
  assert.doesNotMatch(item.detail, /abcdefghijklmnop/);
});

test("an empty folder is not a clear scan", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pre-submit-empty-"));
  const report = await scan(dir);
  assert.equal(report.verdict, "NOT_CHECKED");
  await rm(dir, { recursive: true, force: true });
});

test("a person must confirm human checks", async () => {
  const check = checks.find((item) => item.id === "cws.account.ready");
  const recorded = await recordAttestation(fixture("chrome-good"), check, {
    result: "pass",
    by: "agent",
    evidence: "The dashboard is ready for review and the screenshots are current.",
  });
  assert.equal(recorded.ok, false);
  assert.match(recorded.error, /person/i);
});

test("the command exits 1 for a blocked project and prints the version", () => {
  const result = spawnSync(process.execPath, [bin, fixture("chrome-good")], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, new RegExp(`^pre-submit ${readVersion()}`));
  assert.match(result.stdout, /verdict: BLOCKED/);
});

test("the report page keeps the version at the top right", async () => {
  const report = await scan(fixture("chrome-bad"));
  const html = renderReportHtml(report);
  assert.match(html, new RegExp(`<header><h1>Submission check</h1><p class="version">v${readVersion()}</p></header>`));
  assert.match(pageCss, /\.version\s*\{[^}]*margin-left:\s*auto/);
  assert.doesNotMatch(pageCss, /\.version[^{]*\{[^}]*display:\s*none/);
  const errorPage = renderDocument("Submission check", readVersion(), "<p class=\"verdict BLOCKED\">BLOCKED</p>");
  assert.match(errorPage, /class="version">v/);
});

test("the published checklist page matches the catalog", async () => {
  const page = await readFile(path.join(root, "docs", "index.html"), "utf8");
  assert.equal(page, renderCatalogPage(readVersion()));
  assert.match(page, new RegExp(`<p class="version">v${readVersion()}</p>`));
});

test("firefox manifest id, data collection, and remote code", async () => {
  const bad = await scan(fixture("firefox-bad"));
  assert.deepEqual(bad.stores, ["firefox"]);
  assert.equal(status(bad, "amo.manifest.valid"), "pass");
  assert.equal(status(bad, "amo.manifest.id"), "fail");
  assert.equal(status(bad, "amo.data.collection"), "fail");
  assert.equal(status(bad, "amo.code.remote"), "fail");

  const good = await scan(fixture("firefox-good"));
  assert.deepEqual(good.stores, ["firefox"]);
  assert.equal(status(good, "amo.manifest.valid"), "pass");
  assert.equal(status(good, "amo.manifest.id"), "pass");
  assert.equal(status(good, "amo.data.collection"), "pass");
  assert.equal(status(good, "amo.code.remote"), "pass");
});

test("samsung target API, debuggable release, install permission, and IAP billing permission", async () => {
  const bad = await scan(fixture("samsung-bad"), { store: "samsung" });
  assert.deepEqual(bad.stores, ["samsung"]);
  assert.equal(status(bad, "samsung.target.api"), "fail");
  assert.equal(status(bad, "samsung.release.debuggable"), "fail");
  assert.equal(status(bad, "samsung.install.packages"), "fail");
  assert.equal(status(bad, "samsung.iap.billing-permission"), "fail");

  const good = await scan(fixture("samsung-good"), { store: "samsung" });
  assert.deepEqual(good.stores, ["samsung"]);
  assert.equal(status(good, "samsung.target.api"), "pass");
  assert.equal(status(good, "samsung.release.debuggable"), "pass");
  assert.equal(status(good, "samsung.install.packages"), "pass");
  assert.equal(status(good, "samsung.iap.billing-permission"), "pass");
});

test("a plain Android project is not detected as Samsung Galaxy Store", async () => {
  const play = await scan(fixture("play-good"));
  assert.deepEqual(play.detected, ["google"]);
  const samsung = await scan(fixture("samsung-good"));
  assert.ok(samsung.detected.includes("samsung"));
});
