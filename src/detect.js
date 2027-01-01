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
  const pbxproj = [...ctx.texts.entries()].filter(([rel]) => rel.endsWith(".pbxproj")).map(([, text]) => text).join("\n");
  const macProject = /SDKROOT\s*=\s*macosx|MACOSX_DEPLOYMENT_TARGET/.test(pbxproj);
  const iosProject = /SDKROOT\s*=\s*iphoneos|IPHONEOS_DEPLOYMENT_TARGET/.test(pbxproj);
  for (const file of ctx.files) {
    if (file.rel.includes(".xcodeproj/") || file.rel.includes(".xcworkspace/")) {
      // A macOS-only Xcode project is direct distribution, not the App Store.
      // A mixed project is both. With no readable pbxproj, keep the old guess.
      if (macProject) stores.add("macos");
      if (iosProject || !macProject) stores.add("apple");
    }
    if (/\.(dmg|pkg)$/i.test(file.rel)) stores.add("macos");
  }
  if (/notarytool|Developer ID Application/.test([...ctx.texts.values()].join("\n"))) stores.add("macos");
  for (const [rel, text] of ctx.texts) {
    if (path.posix.basename(rel) === "manifest.json") {
      const json = parseJson(text);
      if (json && typeof json.manifest_version === "number") {
        const gecko = json.browser_specific_settings?.gecko || json.applications?.gecko;
        const safari = json.browser_specific_settings?.safari;
        if (safari) stores.add("safari");
        else if (gecko) stores.add("firefox");
        else stores.add("chrome");
      }
    }
    if (rel.endsWith("Info.plist") && text.includes("com.apple.Safari.web-extension")) stores.add("safari");
    else if (rel.endsWith("Info.plist") && text.includes("<key>CFBundleIdentifier</key>")) {
      // LSMinimumSystemVersion is the macOS bundle key; iOS uses MinimumOSVersion.
      if (text.includes("<key>LSMinimumSystemVersion</key>")) stores.add("macos");
      else stores.add("apple");
    }
    if (/SafariWebExtensionHandler/.test(text)) stores.add("safari");
    if (rel.endsWith("app.json")) {
      const json = parseJson(text);
      if (json?.expo?.ios || json?.ios) stores.add("apple");
      if (json?.expo?.android || json?.android) stores.add("google");
    }
    if (/(^|\/)build\.gradle(\.kts)?$/.test(rel) && /com\.android\.(application|library)|android\s*\{/.test(text)) {
      stores.add("google");
    }
    if (rel.endsWith("AndroidManifest.xml")) stores.add("google");
    // Galaxy Store and the Amazon Appstore have no manifest marker of
    // their own: an ordinary Android project is Google Play until
    // store-specific code says otherwise. Detect them only from explicit
    // Samsung IAP / Galaxy Store tooling or Amazon Appstore SDK markers,
    // and let --store samsung / --store amazon cover the rest.
    if (/com\.samsung\.android\.iap|galaxy_store_upload_apk|seller\.samsungapps\.com/.test(text)) {
      stores.add("samsung");
    }
    if (/com\.amazon\.device|com\.amazon\.android|com\.amazon\.category\.main|<uses-amzn-sdk/.test(text)) {
      stores.add("amazon");
    }
    if (/(^|\/)Package\.appxmanifest$/i.test(rel) || rel.endsWith(".wapproj")) stores.add("microsoft");
    if (/^shopify\.app(\..+)?\.toml$/.test(path.posix.basename(rel))) stores.add("shopify");
    if (path.posix.basename(rel) === "package.json") {
      const json = parseJson(text);
      const deps = { ...(json?.dependencies || {}), ...(json?.devDependencies || {}) };
      if (Object.keys(deps).some((name) => name.startsWith("@shopify/shopify-app") || name === "@shopify/cli")) {
        stores.add("shopify");
      }
    }
    if (rel.endsWith("AppxManifest.xml") && text.includes("schemas.microsoft.com/appx/manifest")) stores.add("microsoft");
    if (path.posix.basename(rel) === "package.json") {
      const json = parseJson(text);
      if (typeof json?.engines?.vscode === "string") stores.add("vscode");
    }
  }
  return [...stores].sort();
}
