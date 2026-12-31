import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  "coverage",
  ".gradle",
  ".dart_tool",
  "Pods",
  "Carthage",
  "DerivedData",
  ".build",
  ".pre-submit",
  "vendor",
  "third_party",
  "__pycache__",
]);

const TEXT_EXT = new Set([
  ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".json", ".html", ".htm",
  ".css", ".xml", ".plist", ".swift", ".m", ".mm", ".h", ".kt", ".kts",
  ".java", ".gradle", ".entitlements", ".storyboard", ".strings", ".txt",
  ".vue", ".svelte", ".dart", ".yaml", ".yml", ".properties", ".pro", ".xcprivacy",
  ".pbxproj", ".xcconfig", ".sh", ".zsh", ".bash",
  ".appxmanifest", ".wapproj", ".csproj", ".md", ".toml", ".rb",
]);

const MAX_FILES = 8000;
const MAX_BYTES = 800_000;
const MAX_DEPTH = 14;

function posixRel(root, full) {
  return path.relative(root, full).split(path.sep).join("/");
}

export async function loadProject(root) {
  const files = [];
  const dirs = new Map();
  let truncated = false;

  function addChild(parent, name) {
    const key = parent;
    if (!dirs.has(key)) dirs.set(key, []);
    dirs.get(key).push(name);
  }

  async function walk(dir, rel, depth) {
    if (truncated || depth > MAX_DEPTH) return;
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.isSymbolicLink()) continue;
      if (ent.name.startsWith(".") && ent.name !== ".well-known" && ent.name !== ".vscodeignore") continue;
      if (SKIP_DIRS.has(ent.name)) continue;
      addChild(rel, ent.name);
      const childRel = rel ? `${rel}/${ent.name}` : ent.name;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (files.length >= MAX_FILES) {
          truncated = true;
          return;
        }
        await walk(full, childRel, depth + 1);
      } else if (ent.isFile()) {
        if (files.length >= MAX_FILES) {
          truncated = true;
          return;
        }
        files.push({ rel: childRel, full, name: ent.name });
      }
    }
  }

  await walk(root, "", 0);

  const texts = new Map();
  for (const file of files) {
    const ext = path.extname(file.name).toLowerCase();
    const named = file.name === "AndroidManifest.xml" || file.name === "Podfile" || file.name === ".vscodeignore";
    if (!TEXT_EXT.has(ext) && !named) continue;
    let buf;
    try {
      buf = await readFile(file.full);
    } catch {
      continue;
    }
    if (buf.length > MAX_BYTES || buf.includes(0)) continue;
    texts.set(file.rel, buf.toString("utf8"));
  }

  return { root, files, texts, dirs, truncated };
}
