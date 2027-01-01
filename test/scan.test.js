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
  assert.equal(status(bad, "play.permissions.contacts-picker"), "fail");
  assert.equal(status(bad, "play.permissions.location-scope"), "fail");
  assert.equal(status(bad, "play.permissions.call-log-verification"), "fail");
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
  assert.equal(status(good, "play.permissions.contacts-picker"), "pass");
  assert.equal(status(good, "play.permissions.location-scope"), "pass");
  assert.equal(status(good, "play.permissions.call-log-verification"), "pass");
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

test("macos developer id, hardened runtime, entitlements, and notarization workflow", async () => {
  const bad = await scan(fixture("macos-bad"));
  assert.deepEqual(bad.stores, ["macos"]);
  assert.equal(status(bad, "macos.signing.developer-id"), "fail");
  assert.equal(status(bad, "macos.hardened-runtime.enabled"), "fail");
  assert.equal(status(bad, "macos.entitlements.get-task-allow"), "fail");
  assert.equal(status(bad, "macos.entitlements.exceptions"), "fail");
  assert.equal(status(bad, "macos.bundle.info"), "fail");
  assert.equal(status(bad, "macos.notarization.workflow"), "fail");
  assert.match(bad.items.find((item) => item.id === "macos.notarization.workflow").detail, /altool/);

  const good = await scan(fixture("macos-good"));
  assert.deepEqual(good.stores, ["macos"]);
  assert.equal(status(good, "macos.signing.developer-id"), "pass");
  assert.equal(status(good, "macos.hardened-runtime.enabled"), "pass");
  assert.equal(status(good, "macos.entitlements.get-task-allow"), "pass");
  assert.equal(status(good, "macos.entitlements.exceptions"), "pass");
  assert.equal(status(good, "macos.bundle.info"), "pass");
  assert.equal(status(good, "macos.notarization.workflow"), "pass");
});

test("amazon target API, version, GMS dependence, 64-bit pairing, and legacy manifest tag", async () => {
  const bad = await scan(fixture("amazon-bad"), { store: "amazon" });
  assert.deepEqual(bad.stores, ["amazon"]);
  assert.equal(status(bad, "amazon.target.api"), "fail");
  assert.equal(status(bad, "amazon.version.declared"), "fail");
  assert.equal(status(bad, "amazon.gms.dependence"), "fail");
  assert.equal(status(bad, "amazon.native.64bit"), "fail");
  assert.equal(status(bad, "amazon.manifest.legacy"), "fail");

  const good = await scan(fixture("amazon-good"), { store: "amazon" });
  assert.deepEqual(good.stores, ["amazon"]);
  assert.equal(status(good, "amazon.target.api"), "pass");
  assert.equal(status(good, "amazon.version.declared"), "pass");
  assert.equal(status(good, "amazon.gms.dependence"), "pass");
  assert.equal(status(good, "amazon.native.64bit"), "pass");
  assert.equal(status(good, "amazon.manifest.legacy"), "pass");
});

test("a plain Android project is not detected as Amazon Appstore", async () => {
  const play = await scan(fixture("play-good"));
  assert.deepEqual(play.detected, ["google"]);
  const amazon = await scan(fixture("amazon-good"));
  assert.ok(amazon.detected.includes("amazon"));
});

test("microsoft package identity, version, assets, and restricted capabilities", async () => {
  const bad = await scan(fixture("microsoft-bad"));
  assert.deepEqual(bad.stores, ["microsoft"]);
  assert.equal(status(bad, "ms.package.identity"), "fail");
  assert.equal(status(bad, "ms.package.version"), "fail");
  assert.equal(status(bad, "ms.package.assets"), "fail");
  assert.equal(status(bad, "ms.capabilities.restricted"), "fail");

  const good = await scan(fixture("microsoft-good"));
  assert.deepEqual(good.stores, ["microsoft"]);
  assert.equal(status(good, "ms.package.identity"), "pass");
  assert.equal(status(good, "ms.package.version"), "pass");
  assert.equal(status(good, "ms.package.assets"), "pass");
  assert.equal(status(good, "ms.capabilities.restricted"), "pass");
});

test("vscode manifest, listing, and packaging checks", async () => {
  const bad = await scan(fixture("vscode-bad"));
  assert.deepEqual(bad.stores, ["vscode"]);
  for (const id of [
    "vscode.manifest.required", "vscode.manifest.entry", "vscode.api.proposed",
    "vscode.package.vscodeignore", "vscode.listing.metadata", "vscode.listing.icon",
    "vscode.listing.readme", "vscode.listing.repository", "vscode.trust.capabilities",
  ]) assert.equal(status(bad, id), "fail", id);

  const good = await scan(fixture("vscode-good"));
  assert.deepEqual(good.stores, ["vscode"]);
  for (const id of [
    "vscode.manifest.required", "vscode.manifest.entry", "vscode.api.proposed",
    "vscode.package.vscodeignore", "vscode.listing.metadata", "vscode.listing.icon",
    "vscode.listing.readme", "vscode.listing.repository", "vscode.trust.capabilities",
  ]) assert.equal(status(good, id), "pass", id);
});

test("shopify config, compliance webhooks, scopes, and GraphQL-only API", async () => {
  const bad = await scan(fixture("shopify-bad"));
  assert.deepEqual(bad.stores, ["shopify"]);
  assert.equal(status(bad, "shopify.config.app-url"), "fail");
  assert.equal(status(bad, "shopify.webhooks.compliance"), "fail");
  assert.match(bad.items.find((item) => item.id === "shopify.webhooks.compliance").detail, /customers\/data_request/);
  assert.equal(status(bad, "shopify.webhooks.uri"), "fail");
  assert.equal(status(bad, "shopify.scopes.sensitive"), "fail");
  assert.equal(status(bad, "shopify.api.graphql-only"), "fail");

  const good = await scan(fixture("shopify-good"));
  assert.deepEqual(good.stores, ["shopify"]);
  assert.equal(status(good, "shopify.config.app-url"), "pass");
  assert.equal(status(good, "shopify.webhooks.compliance"), "pass");
  assert.equal(status(good, "shopify.webhooks.uri"), "pass");
  assert.equal(status(good, "shopify.scopes.sensitive"), "pass");
  assert.equal(status(good, "shopify.api.graphql-only"), "pass");
});

test("safari manifest, host access, background, and native messaging", async () => {
  const bad = await scan(fixture("safari-bad"));
  assert.deepEqual(bad.stores, ["safari"]);
  assert.equal(status(bad, "safari.manifest.valid"), "pass");
  assert.equal(status(bad, "safari.manifest.files"), "fail");
  assert.match(bad.items.find((item) => item.id === "safari.manifest.files").detail, /Background\.js/);
  assert.equal(status(bad, "safari.code.remote"), "fail");
  assert.equal(status(bad, "safari.permissions.host"), "fail");
  assert.equal(status(bad, "safari.permissions.unused"), "fail");
  assert.equal(status(bad, "safari.background.nonpersistent"), "fail");
  assert.equal(status(bad, "safari.native-messaging.handler"), "fail");
  assert.equal(status(bad, "safari.manifest.metadata"), "fail");

  const good = await scan(fixture("safari-good"));
  assert.deepEqual(good.stores, ["safari"]);
  assert.equal(status(good, "safari.manifest.valid"), "pass");
  assert.equal(status(good, "safari.manifest.files"), "pass");
  assert.equal(status(good, "safari.code.remote"), "pass");
  assert.equal(status(good, "safari.permissions.host"), "pass");
  assert.equal(status(good, "safari.permissions.unused"), "pass");
  assert.equal(status(good, "safari.background.nonpersistent"), "pass");
  assert.equal(status(good, "safari.native-messaging.handler"), "pass");
  assert.equal(status(good, "safari.manifest.metadata"), "pass");
});
