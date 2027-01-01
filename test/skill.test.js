import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { assertGroupsCoverCatalog } from "../src/groups.js";
import { buildSkillDir } from "../src/pack.js";
import { platforms, repoSkillFiles, skillNames } from "../src/skill-pages.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("every check sits in a platform group", () => {
  assertGroupsCoverCatalog();
});

test("skill files match the generator", async () => {
  for (const [rel, text] of repoSkillFiles()) {
    const disk = await readFile(path.join(root, rel), "utf8");
    assert.equal(disk, text, rel);
    const body = text.replace(/^---\n[\s\S]*?\n---\n/, "");
    assert.ok(body.split("\n").length < 500, `${rel} is too long`);
  }
});

test("skill names and descriptions can be discovered", () => {
  for (const [rel, text] of repoSkillFiles()) {
    if (!rel.endsWith("SKILL.md")) continue;
    const name = text.match(/^name: (.+)$/m)[1];
    const description = JSON.parse(text.match(/^description: (.+)$/m)[1]);
    assert.equal(name, path.basename(path.dirname(rel)));
    assert.match(name, /^[a-z0-9-]{1,64}$/);
    assert.doesNotMatch(description, /^(You|I)\b/);
    assert.match(description, /^Checks /);
    assert.ok(description.length < 1024);
    assert.ok(!/20\d{2}/.test(text), `${rel} has a date`);
  }
  assert.deepEqual(skillNames, ["pre-submit", ...platforms.map((platform) => platform.skill)]);
});

test("each platform skill lists only that store", () => {
  const files = repoSkillFiles();
  const umbrella = files.get("skills/pre-submit/SKILL.md");
  for (const platform of platforms) {
    assert.match(umbrella, new RegExp(`\\(${platform.file}\\)`));
    const page = files.get(`skills/${platform.skill}/SKILL.md`);
    const prefixFor = { chrome: "cws.", firefox: "amo.", microsoft: "`ms.", apple: "apple.", google: "play.", samsung: "samsung.", macos: "macos.", amazon: "amazon.", shopify: "shopify.", vscode: "vscode.", safari: "safari." };
    assert.match(page, new RegExp(prefixFor[platform.store].replace(".", "\\.")));
    assert.match(page, /ship\.scan\.complete/);
    for (const other of platforms) {
      if (other === platform) continue;
      assert.doesNotMatch(page, new RegExp(prefixFor[other.store].replace(".", "\\.")));
    }
  }
});

test("a packed platform skill scans a project", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "packed-skill-"));
  const skill = path.join(dir, "checking-app-store");
  await buildSkillDir("checking-app-store", skill);
  const help = spawnSync(process.execPath, ["scripts/pre-submit.mjs", "--help"], { cwd: skill, encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /pre-submit/);
  const scan = spawnSync(process.execPath, ["scripts/pre-submit.mjs", path.join(root, "test/fixtures/apple-good"), "--store", "apple", "--json"], {
    cwd: skill,
    encoding: "utf8",
  });
  assert.equal(scan.status, 1);
  const report = JSON.parse(scan.stdout);
  assert.equal(report.verdict, "BLOCKED");
  assert.equal(report.stores[0], "apple");
  const page = await readFile(path.join(skill, "SKILL.md"), "utf8");
  assert.match(page, /node scripts\/pre-submit\.mjs/);
  assert.doesNotMatch(page, /node bin\/pre-submit\.mjs/);
  await rm(dir, { recursive: true, force: true });
});
