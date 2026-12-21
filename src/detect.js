import path from "node:path";

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function detectStores(ctx) {
  const stores = new Set();
  for (const file of ctx.files) {
    if (file.rel.includes(".xcodeproj/") || file.rel.includes(".xcworkspace/")) stores.add("apple");
  }
  for (const [rel, text] of ctx.texts) {
    if (path.posix.basename(rel) === "manifest.json") {
      const json = parseJson(text);
      if (json && typeof json.manifest_version === "number") {
        const gecko = json.browser_specific_settings?.gecko || json.applications?.gecko;
        if (gecko) stores.add("firefox");
        else stores.add("chrome");
      }
    }
    if (rel.endsWith("Info.plist") && text.includes("<key>CFBundleIdentifier</key>")) stores.add("apple");
    if (rel.endsWith("app.json")) {
      const json = parseJson(text);
      if (json?.expo?.ios || json?.ios) stores.add("apple");
      if (json?.expo?.android || json?.android) stores.add("google");
    }
    if (/(^|\/)build\.gradle(\.kts)?$/.test(rel) && /com\.android\.(application|library)|android\s*\{/.test(text)) {
      stores.add("google");
    }
    if (rel.endsWith("AndroidManifest.xml")) stores.add("google");
    // The Amazon Appstore has no manifest marker of its own: an ordinary
    // Android project is Google Play until Amazon-specific code says
    // otherwise. Detect Amazon only from explicit Appstore SDK markers,
    // and let --store amazon cover the rest.
    if (/com\.amazon\.device|com\.amazon\.android|com\.amazon\.category\.main|<uses-amzn-sdk/.test(text)) {
      stores.add("amazon");
    }
  }
  return [...stores].sort();
}
