#!/usr/bin/env node
import path from "node:path";
import { packSkill } from "../src/pack.js";
import { skillNames } from "../src/skill-pages.js";
import { packageRoot } from "../src/version.js";

const dest = path.join(packageRoot, "dist");
for (const name of skillNames) {
  const zip = path.join(dest, `${name}.zip`);
  await packSkill(name, zip);
  process.stdout.write(`Wrote dist/${name}.zip\n`);
}
