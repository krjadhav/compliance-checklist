import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { packedSkillFiles, skillNames } from "./skill-pages.js";
import { packageRoot, readVersion } from "./version.js";

const launcher = `#!/usr/bin/env node
import { main } from "../src/cli.js";

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error) => {
    process.stderr.write(\`\${error.stack || error.message}\\n\`);
    process.exit(2);
  },
);
`;

export async function buildSkillDir(name, dest) {
  if (!skillNames.includes(name)) throw new Error(`Unknown skill ${name}`);
  await rm(dest, { recursive: true, force: true });
  await mkdir(path.join(dest, "scripts"), { recursive: true });
  await mkdir(path.join(dest, "src"), { recursive: true });
  for (const [rel, text] of packedSkillFiles(name)) {
    const file = path.join(dest, rel);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
  }
  const sources = await readdir(path.join(packageRoot, "src"));
  for (const file of sources) {
    if (!file.endsWith(".js")) continue;
    await writeFile(path.join(dest, "src", file), await readFile(path.join(packageRoot, "src", file)));
  }
  await writeFile(path.join(dest, "scripts", "pre-submit.mjs"), launcher);
  await writeFile(path.join(dest, "package.json"), `${JSON.stringify({
    name,
    private: true,
    type: "module",
    version: readVersion(),
  }, null, 2)}\n`);
}

export async function packSkill(name, zipPath) {
  const root = await mkdtempPath();
  const dir = path.join(root, name);
  await buildSkillDir(name, dir);
  await mkdir(path.dirname(zipPath), { recursive: true });
  await rm(zipPath, { force: true });
  execFileSync("zip", ["-qr", zipPath, name], { cwd: root });
  await rm(root, { recursive: true, force: true });
}

async function mkdtempPath() {
  const { mkdtemp } = await import("node:fs/promises");
  return mkdtemp(path.join(tmpdir(), "pre-submit-skill-"));
}
