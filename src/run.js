import { autoChecks } from "./auto.js";
import { readAttestations } from "./attest.js";
import { checks } from "./catalog.js";
import { detectStores } from "./detect.js";
import { evaluate } from "./evaluate.js";
import { readVersion } from "./version.js";
import { loadProject } from "./walk.js";

const STORE_FLAGS = new Set(["chrome", "apple", "google", "firefox", "samsung", "macos", "amazon", "microsoft", "shopify", "vscode", "safari", "auto"]);

export async function scan(root, { store = "auto", strict = false } = {}) {
  if (!STORE_FLAGS.has(store)) {
    throw new Error(`Unknown store "${store}". Use chrome, apple, google, firefox, samsung, macos, amazon, microsoft, shopify, vscode, safari, or auto.`);
  }
  const ctx = await loadProject(root);
  const detected = detectStores(ctx);
  const stores = store === "auto" ? detected : [store];
  const autoResults = {};
  for (const check of checks) {
    if (check.kind !== "auto") continue;
    const applies = check.store === "ship" ? stores.length > 0 : stores.includes(check.store);
    if (!applies) continue;
    autoResults[check.id] = await autoChecks[check.id](ctx);
  }
  const attestations = await readAttestations(root);
  const evaluated = evaluate({ stores, autoResults, attestations, strict });
  return {
    tool: "pre-submit",
    version: readVersion(),
    target: root,
    stores,
    detected,
    strict,
    truncated: ctx.truncated,
    ...evaluated,
  };
}
