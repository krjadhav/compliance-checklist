#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { repoSkillFiles } from "../src/skill-pages.js";
import { packageRoot } from "../src/version.js";

const files = repoSkillFiles();
for (const [rel, text] of files) {
  const file = path.join(packageRoot, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
  process.stdout.write(`Wrote ${rel}\n`);
}
