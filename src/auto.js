import path from "node:path";

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

function debugPath(rel) {
  return /(^|\/)(debug|androidTest|test|tests)(\/|$)/.test(rel);
}

function under(dir, rel) {
  if (dir === "" || dir === ".") return true;
  return rel === dir || rel.startsWith(`${dir}/`);
}

function textsUnder(ctx, dir, skipName) {
  let blob = "";
  const files = [];
  for (const [rel, text] of ctx.texts) {
    if (!under(dir, rel)) continue;
    if (skipName && rel.endsWith(`/${skipName}`)) continue;
    if (path.posix.basename(rel) === skipName && path.posix.dirname(rel) === (dir || ".")) continue;
    blob += `\n${text}`;
    files.push(rel);
  }
  return { blob, files };
}

function chromeManifests(ctx) {
  const found = [];
  for (const [rel, text] of ctx.texts) {
    if (path.posix.basename(rel) !== "manifest.json") continue;
    const json = parseJson(text);
    if (!json || typeof json.manifest_version !== "number") continue;
    found.push({
      rel,
      dir: path.posix.dirname(rel) === "." ? "" : path.posix.dirname(rel),
      json,
    });
  }
  found.sort((a, b) => a.rel.split("/").length - b.rel.split("/").length || a.rel.localeCompare(b.rel));
  return found;
}

function firefoxManifests(ctx) {
  return chromeManifests(ctx);
}

function addPath(paths, value) {
  if (typeof value !== "string") return;
  if (value.includes("*") || /^(https?:)?\/\//.test(value) || value.startsWith("data:")) return;
  paths.push(value.split("?")[0]);
}

function manifestPaths(json) {
  const paths = [];
  const bg = json.background || {};
  addPath(paths, bg.service_worker);
  addPath(paths, bg.page);
  for (const rule of json.declarative_net_request?.rule_resources || []) addPath(paths, rule.path);
  for (const script of bg.scripts || []) addPath(paths, script);
  for (const page of json.chrome_url_overrides ? Object.values(json.chrome_url_overrides) : []) {
    addPath(paths, page);
  }
  addPath(paths, json.devtools_page);
  addPath(paths, json.options_ui?.page);
  addPath(paths, json.options_page);
  addPath(paths, json.side_panel?.default_path);
  addPath(paths, json.action?.default_popup);
  addPath(paths, json.browser_action?.default_popup);
  const icons = [
    json.icons,
    json.action?.default_icon,
    json.browser_action?.default_icon,
  ];
  for (const icon of icons) {
    if (typeof icon === "string") addPath(paths, icon);
    else if (icon && typeof icon === "object") {
      for (const value of Object.values(icon)) addPath(paths, value);
    }
  }
  for (const cs of json.content_scripts || []) {
    for (const file of [...(cs.js || []), ...(cs.css || [])]) addPath(paths, file);
  }
  for (const page of json.sandbox?.pages || []) addPath(paths, page);
  const resources = json.web_accessible_resources || [];
  for (const entry of resources) {
    if (typeof entry === "string") addPath(paths, entry);
    else for (const file of entry.resources || []) addPath(paths, file);
  }
  return paths;
}

function existsExact(ctx, dir, fileRel) {
  const parts = fileRel.split("/").filter(Boolean);
  let cur = dir;
  for (let i = 0; i < parts.length; i += 1) {
    const names = ctx.dirs.get(cur) || [];
    const part = parts[i];
    if (!names.includes(part)) {
      const folded = names.find((name) => name.toLowerCase() === part.toLowerCase());
      const at = [cur, ...parts.slice(0, i + 1)].filter(Boolean).join("/");
      if (folded) return { ok: false, reason: `${at} does not match the on-disk name ${folded}` };
      return { ok: false, reason: `missing ${at}` };
    }
    cur = cur ? `${cur}/${part}` : part;
  }
  return { ok: true };
}

const PERMISSION_NEEDLES = {
  storage: /chrome\.storage\b/,
  tabs: /chrome\.tabs\b/,
  cookies: /chrome\.cookies\b/,
  scripting: /chrome\.scripting\b/,
  alarms: /chrome\.alarms\b/,
  notifications: /chrome\.notifications\b/,
  identity: /chrome\.identity\b/,
  contextMenus: /chrome\.contextMenus\b/,
  webRequest: /chrome\.webRequest\b/,
  declarativeNetRequest: /chrome\.declarativeNetRequest\b/,
  declarativeNetRequestFeedback: /chrome\.declarativeNetRequest\b/,
  history: /chrome\.history\b/,
  bookmarks: /chrome\.bookmarks\b/,
  downloads: /chrome\.downloads\b/,
  topSites: /chrome\.topSites\b/,
  browsingData: /chrome\.browsingData\b/,
  management: /chrome\.management\b/,
  pageCapture: /chrome\.pageCapture\b/,
  tabGroups: /chrome\.tabGroups\b/,
  sidePanel: /chrome\.sidePanel\b/,
  offscreen: /chrome\.offscreen\b/,
  tts: /chrome\.tts\b/,
  webNavigation: /chrome\.webNavigation\b/,
  desktopCapture: /chrome\.desktopCapture\b/,
  tabCapture: /chrome\.tabCapture\b/,
  "system.storage": /chrome\.system\.storage\b/,
};

const BROAD_HOSTS = new Set(["<all_urls>", "*://*/*", "http://*/*", "https://*/*", "*://*/"]);

const RESTRICTED_PERMISSIONS = [
  "android.permission.READ_SMS",
  "android.permission.SEND_SMS",
  "android.permission.RECEIVE_SMS",
  "android.permission.RECEIVE_MMS",
  "android.permission.READ_CALL_LOG",
  "android.permission.WRITE_CALL_LOG",
  "android.permission.PROCESS_OUTGOING_CALLS",
  "android.permission.MANAGE_EXTERNAL_STORAGE",
  "android.permission.QUERY_ALL_PACKAGES",
  "android.permission.ACCESS_BACKGROUND_LOCATION",
  "android.permission.SYSTEM_ALERT_WINDOW",
  "android.permission.READ_MEDIA_IMAGES",
  "android.permission.READ_MEDIA_VIDEO",
  "android.permission.REQUEST_INSTALL_PACKAGES",
];

function joinProblems(problems) {
  return problems.slice(0, 12).join("\n");
}

function manifestPermission(ctx, name) {
  const problems = [];
  for (const [rel, text] of ctx.texts) {
    if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
    if (text.includes(name)) problems.push(`${rel}: ${name}`);
  }
  return problems;
}

function noManifest() {
  return { status: "fail", detail: "No manifest.json with a numeric manifest_version." };
}

function windowsManifests(ctx) {
  const found = [];
  for (const [rel, text] of ctx.texts) {
    const base = path.posix.basename(rel).toLowerCase();
    if (base !== "package.appxmanifest" && base !== "appxmanifest.xml") continue;
    if (!/<Package[\s>]/.test(text)) continue;
    found.push({ rel, dir: path.posix.dirname(rel) === "." ? "" : path.posix.dirname(rel), text });
  }
  found.sort((a, b) => a.rel.split("/").length - b.rel.split("/").length || a.rel.localeCompare(b.rel));
  return found;
}

function vscodeManifests(ctx) {
  const found = [];
  for (const [rel, text] of ctx.texts) {
    if (path.posix.basename(rel) !== "package.json") continue;
    const json = parseJson(text);
    if (!json || typeof json.engines?.vscode !== "string") continue;
    found.push({ rel, dir: path.posix.dirname(rel) === "." ? "" : path.posix.dirname(rel), json });
  }
  found.sort((a, b) => a.rel.split("/").length - b.rel.split("/").length || a.rel.localeCompare(b.rel));
  return found;
}

function xmlAttr(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`));
  return match ? match[1] : "";
}

function xmlTag(text, name) {
  const match = text.match(new RegExp(`<(?:[A-Za-z0-9]+:)?${name}\\b[^>]*>`));
  return match ? match[0] : "";
}

function xmlText(text, name) {
  const match = text.match(new RegExp(`<(?:[A-Za-z0-9]+:)?${name}\\b[^>]*>([^<]*)<`));
  return match ? match[1].trim() : "";
}

function noWindowsManifest() {
  return { status: "fail", detail: "No Package.appxmanifest found. Attest the EXE/MSI route if that is the submission." };
}
function noVscode() {
  return { status: "fail", detail: "No package.json with engines.vscode." };
}

// Extension-manifest reference list, plus AI/Azure/Chat from the Marketplace
// categories documentation; the two official lists differ (see PR notes).
const VSCODE_CATEGORIES = new Set([
  "Programming Languages", "Snippets", "Linters", "Themes", "Debuggers",
  "Formatters", "Keymaps", "SCM Providers", "Other", "Extension Packs",
  "Language Packs", "Data Science", "Machine Learning", "Visualization",
  "Notebooks", "Education", "Testing", "AI", "Azure", "Chat",
]);

export const autoChecks = {
  "cws.manifest.valid": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = manifests
      .filter((item) => item.json.manifest_version !== 3)
      .map((item) => `${item.rel} declares manifest_version ${item.json.manifest_version}`);
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: manifests.map((item) => item.rel).join(", ") };
  },

  "cws.manifest.files": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      for (const fileRel of manifestPaths(item.json)) {
        const found = existsExact(ctx, item.dir, fileRel);
        if (!found.ok) problems.push(`${item.rel}: ${found.reason}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Referenced files exist with matching case." };
  },

  "cws.mv3.remote-code": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    const scriptSrc = /<script\b[^>]*\bsrc\s*=\s*['"](?:https?:)?\/\/[^'"]+/gi;
    const remoteImport = /\bimport\s*(?:[^'"]*from\s*)?\(?\s*['"]https?:\/\/[^'"]+/gi;
    const importScripts = /importScripts\s*\(\s*['"]https?:\/\/[^'"]+/gi;
    for (const item of manifests) {
      const bg = item.json.background?.service_worker;
      if (typeof bg === "string" && /^https?:\/\//.test(bg)) {
        problems.push(`${item.rel}: service_worker is a remote URL`);
      }
      for (const [rel, text] of ctx.texts) {
        if (!under(item.dir, rel)) continue;
        for (const match of text.matchAll(scriptSrc)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote script ${match[0].slice(0, 120)}`);
        }
        for (const match of text.matchAll(remoteImport)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote import`);
        }
        for (const match of text.matchAll(importScripts)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote importScripts`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No remote script URL in the package." };
  },

  "cws.mv3.string-exec": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    const pattern = /\beval\s*\(|\bnew\s+Function\s*\(|\bsetTimeout\s*\(\s*['"`]|\bsetInterval\s*\(\s*['"`]|unsafe-eval/g;
    for (const item of manifests) {
      const policy = JSON.stringify(item.json.content_security_policy || "");
      if (policy.includes("unsafe-eval")) problems.push(`${item.rel}: content_security_policy allows unsafe-eval`);
      for (const [rel, text] of ctx.texts) {
        if (!under(item.dir, rel) || rel.endsWith(".json")) continue;
        for (const match of text.matchAll(pattern)) {
          problems.push(`${rel}:${lineOf(text, match.index)} ${match[0].slice(0, 40)}`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No string execution found." };
  },

  "cws.permissions.unused": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const declared = [
        ...(item.json.permissions || []),
        ...(item.json.optional_permissions || []),
      ].filter((name) => typeof name === "string" && PERMISSION_NEEDLES[name]);
      const { blob } = textsUnder(ctx, item.dir, "manifest.json");
      for (const name of declared) {
        if (!PERMISSION_NEEDLES[name].test(blob)) {
          problems.push(`${item.rel}: ${name} is declared and not called`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Declared API permissions that this scan knows are called." };
  },

  "cws.permissions.broad-host": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const hosts = [
        ...(item.json.host_permissions || []),
        ...(item.json.permissions || []),
        ...(item.json.optional_host_permissions || []),
        ...(item.json.optional_permissions || []),
      ];
      for (const host of hosts) {
        if (typeof host === "string" && BROAD_HOSTS.has(host)) {
          problems.push(`${item.rel}: ${host}`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No all-sites host pattern." };
  },

  "cws.metadata.listing": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const { json } = item;
      const name = typeof json.name === "string" ? json.name.trim() : "";
      const description = typeof json.description === "string" ? json.description.trim() : "";
      if (name.length < 2 || name.startsWith("__MSG_")) {
        problems.push(`${item.rel}: name is missing. A localized name still needs a default message.`);
      }
      if (description.length < 40) {
        problems.push(`${item.rel}: description is shorter than a sentence (${description.length} characters).`);
      }
      const icon = json.icons?.["128"] || json.icons?.[128];
      if (!icon) problems.push(`${item.rel}: icons.128 is missing`);
      else {
        const found = existsExact(ctx, item.dir, String(icon).split("?")[0]);
        if (!found.ok) problems.push(`${item.rel}: ${found.reason}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Name, description, and 128px icon are present." };
  },

  "cws.metadata.repetition": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const description = String(item.json.description || "");
      const counts = new Map();
      for (const word of description.toLowerCase().match(/[a-z][a-z0-9']{3,}/g) || []) {
        counts.set(word, (counts.get(word) || 0) + 1);
      }
      const hot = [...counts.entries()].filter(([, count]) => count >= 6);
      if (hot.length) {
        problems.push(`${item.rel}: repeated ${hot.map(([word, count]) => `${word} (${count})`).join(", ")}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Description does not repeat a word six times." };
  },

  "cws.code.obfuscated": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      for (const [rel, text] of ctx.texts) {
        if (!under(item.dir, rel) || !/\.(js|mjs|cjs)$/.test(rel)) continue;
        if (/_0x[a-f0-9]{4,}/i.test(text) || /eval\s*\(\s*atob\s*\(/.test(text)) {
          problems.push(`${rel}: packed or decoded execution`);
          continue;
        }
        const hex = text.match(/\\x[0-9a-f]{2}/gi);
        if (hex && hex.length > 40) problems.push(`${rel}: ${hex.length} hex escapes`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No packed code found." };
  },

  "cws.transport.https": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    return httpFindings(ctx, manifests.map((item) => item.dir));
  },

  "cws.permissions.optional-runtime": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const optional = [
        ...(item.json.optional_permissions || []),
        ...(item.json.optional_host_permissions || []),
      ].filter((name) => typeof name === "string");
      if (optional.length === 0) continue;
      const { blob } = textsUnder(ctx, item.dir, "manifest.json");
      if (!/chrome\.permissions\.request\b/.test(blob)) {
        problems.push(`${item.rel}: optional ${optional.join(", ")} declared and chrome.permissions.request is never called`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Optional permissions are requested at runtime, or none are declared." };
  },

  "cws.permissions.net-request": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const declared = [
        ...(item.json.permissions || []),
        ...(item.json.optional_permissions || []),
      ];
      if (declared.includes("webRequestBlocking")) {
        problems.push(`${item.rel}: webRequestBlocking is policy-installed only in Manifest V3; use declarativeNetRequest rules`);
      }
      if (declared.includes("declarativeNetRequestFeedback")) {
        problems.push(`${item.rel}: declarativeNetRequestFeedback is ignored for Chrome Web Store installs`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No webRequestBlocking or declarativeNetRequestFeedback declared." };
  },

  "cws.permissions.sidepanel-offscreen": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const declared = [
        ...(item.json.permissions || []),
        ...(item.json.optional_permissions || []),
      ];
      const hasSidePanelPermission = declared.includes("sidePanel");
      const hasSidePanelPage = typeof item.json.side_panel?.default_path === "string";
      if (hasSidePanelPermission && !hasSidePanelPage) {
        problems.push(`${item.rel}: sidePanel permission without side_panel.default_path`);
      }
      if (hasSidePanelPage && !hasSidePanelPermission) {
        problems.push(`${item.rel}: side_panel.default_path without the sidePanel permission`);
      }
      const { blob } = textsUnder(ctx, item.dir, "manifest.json");
      const createsDocument = /chrome\.offscreen\.createDocument\b/.test(blob);
      if (declared.includes("offscreen") && !createsDocument) {
        problems.push(`${item.rel}: offscreen permission declared and chrome.offscreen.createDocument is never called`);
      }
      if (createsDocument && !/justification\s*:\s*['"`][^'"`]{8,}['"`]/.test(blob)) {
        problems.push(`${item.rel}: offscreen.createDocument without a justification string`);
      }
      if (createsDocument && !/reasons\s*:/.test(blob)) {
        problems.push(`${item.rel}: offscreen.createDocument without reasons`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Side panel and offscreen declarations are wired to a surface, or absent." };
  },


  "amo.manifest.valid": async (ctx) => {
    const manifests = firefoxManifests(ctx);
    if (manifests.length === 0) return { status: "fail", detail: "No manifest.json with a numeric manifest_version." };
    const problems = manifests
      .filter((item) => ![2, 3].includes(item.json.manifest_version))
      .map((item) => `${item.rel} declares manifest_version ${item.json.manifest_version}`);
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: manifests.map((item) => item.rel).join(", ") };
  },

  "amo.manifest.id": async (ctx) => {
    const manifests = firefoxManifests(ctx);
    if (manifests.length === 0) return { status: "fail", detail: "No manifest.json with a numeric manifest_version." };
    const problems = [];
    for (const item of manifests) {
      const id = item.json.browser_specific_settings?.gecko?.id || item.json.applications?.gecko?.id;
      if (!id) problems.push(`${item.rel}: browser_specific_settings.gecko.id is missing`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "A gecko add-on ID is declared." };
  },

  "amo.data.collection": async (ctx) => {
    const manifests = firefoxManifests(ctx);
    if (manifests.length === 0) return { status: "fail", detail: "No manifest.json with a numeric manifest_version." };
    const problems = [];
    for (const item of manifests) {
      const declared = item.json.browser_specific_settings?.gecko?.data_collection_permissions;
      if (!declared) {
        problems.push(`${item.rel}: browser_specific_settings.gecko.data_collection_permissions is missing`);
        continue;
      }
      const required = Array.isArray(declared.required) ? declared.required : [];
      if (required.includes("technicalAndInteraction")) {
        problems.push(`${item.rel}: technicalAndInteraction cannot be a required data type`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Data collection is declared in the manifest." };
  },

  "amo.code.remote": async (ctx) => {
    const manifests = firefoxManifests(ctx);
    if (manifests.length === 0) return { status: "fail", detail: "No manifest.json with a numeric manifest_version." };
    const problems = [];
    const scriptSrc = /<script\b[^>]*\bsrc\s*=\s*['"](?:https?:)?\/\/[^'"]+/gi;
    const remoteImport = /\bimport\s*(?:[^'"]*from\s*)?\(?\s*['"]https?:\/\/[^'"]+/gi;
    const importScripts = /importScripts\s*\(\s*['"]https?:\/\/[^'"]+/gi;
    for (const item of manifests) {
      const csp = JSON.stringify(item.json.content_security_policy || "");
      if (/https?:\/\//.test(csp)) problems.push(`${item.rel}: content_security_policy allows a remote origin`);
      for (const [rel, text] of ctx.texts) {
        if (!under(item.dir, rel)) continue;
        for (const match of text.matchAll(scriptSrc)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote script ${match[0].slice(0, 120)}`);
        }
        for (const match of text.matchAll(remoteImport)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote import`);
        }
        for (const match of text.matchAll(importScripts)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote importScripts`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No remote script URL in the package." };
  },

  "apple.privacy.usage": async (ctx) => {
    const sources = appleSources(ctx);
    const purposes = purposeMap(ctx);
    if (sources.length === 0 && purposes.size === 0 && !hasAppleProject(ctx)) {
      return { status: "skip", detail: "No Apple app sources." };
    }
    const problems = [];
    const blob = sources.map(([, text]) => text).join("\n");
    for (const rule of USAGE_RULES) {
      if (!rule.re.test(blob)) continue;
      const hit = rule.keys.some((key) => (purposes.get(key) || "").trim().length >= 20);
      if (!hit) {
        problems.push(`${rule.label} is used and ${rule.keys.join(" or ")} is missing or shorter than 20 characters.`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    if (purposes.size === 0 && sources.length === 0) {
      return { status: "fail", detail: "No Info.plist or Expo infoPlist was found for this Apple project." };
    }
    return { status: "pass", detail: "Purpose strings cover the protected APIs this scan found." };
  },

  "apple.privacy.manifest": async (ctx) => {
    const sources = appleSources(ctx);
    const blob = sources.map(([, text]) => text).join("\n");
    const needed = REQUIRED_REASON_APIS.filter((api) => api.re.test(blob));
    if (needed.length === 0) return { status: "pass", detail: "No required-reason API call found." };
    const manifests = [...ctx.texts.entries()].filter(([rel]) => rel.endsWith("PrivacyInfo.xcprivacy"));
    if (manifests.length === 0) {
      return {
        status: "fail",
        detail: `Missing PrivacyInfo.xcprivacy for ${needed.map((api) => api.category).join(", ")}.`,
      };
    }
    const declared = manifests.map(([, text]) => text).join("\n");
    const missing = needed.filter((api) => !declared.includes(api.category));
    if (missing.length) {
      return {
        status: "fail",
        detail: `Privacy manifest does not declare ${missing.map((api) => api.category).join(", ")}.`,
      };
    }
    return { status: "pass", detail: "Privacy manifest declares the required-reason categories this scan found." };
  },

  "apple.binary.uiwebview": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!/\.(swift|m|mm|h|plist|pbxproj|json|gradle)$/.test(rel)) continue;
      const match = text.match(/\bUIWebView\b/);
      if (match) problems.push(`${rel}:${lineOf(text, match.index)} UIWebView`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No UIWebView symbol." };
  },

  "apple.privacy.encryption": async (ctx) => {
    let answered = false;
    for (const [rel, text] of ctx.texts) {
      if (rel.endsWith("Info.plist") && text.includes("ITSAppUsesNonExemptEncryption")) answered = true;
      if (rel.endsWith(".pbxproj") && text.includes("INFOPLIST_KEY_ITSAppUsesNonExemptEncryption")) answered = true;
      if (rel.endsWith("app.json") || rel.endsWith("app.config.js") || rel.endsWith("app.config.ts")) {
        if (text.includes("ITSAppUsesNonExemptEncryption")) answered = true;
      }
    }
    if (!answered && [...ctx.texts.keys()].some((rel) => rel.endsWith("Info.plist") || rel.includes(".xcodeproj/"))) {
      return {
        status: "fail",
        detail: "ITSAppUsesNonExemptEncryption is not set in Info.plist, the Expo config, or INFOPLIST_KEY_ITSAppUsesNonExemptEncryption.",
      };
    }
    if (!answered) {
      return { status: "fail", detail: "No encryption answer found. Set ITSAppUsesNonExemptEncryption before upload." };
    }
    return { status: "pass", detail: "Export compliance is answered in the project." };
  },

  "apple.review.localhost": async (ctx) => localhostFindings(ctx, appleSourceExt),

  "apple.metadata.placeholder": async (ctx) => {
    const problems = [];
    const pattern = /lorem ipsum|your app name|app name here|placeholder text/gi;
    for (const [rel, text] of appleSources(ctx)) {
      for (const match of text.matchAll(pattern)) {
        problems.push(`${rel}:${lineOf(text, match.index)} ${match[0]}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No placeholder copy found." };
  },

  "play.target.api": async (ctx) => {
    const values = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (!/gradle|xml|kts|properties/.test(rel)) continue;
      for (const match of text.matchAll(/targetSdk(?:Version)?\s*=?\s*(\d+)/g)) {
        values.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
      for (const match of text.matchAll(/android:targetSdkVersion="(\d+)"/g)) {
        values.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
    }
    if (values.length === 0) {
      return {
        status: "fail",
        detail: "No numeric targetSdk or targetSdkVersion. Phone and tablet updates need API 36.",
      };
    }
    const low = values.filter((item) => item.value < 36);
    if (low.length) {
      return {
        status: "fail",
        detail: `${low.map((item) => `${item.rel}:${item.line} targets API ${item.value}`).join("\n")}\nPhones and tablets need API 36. Attest pass only for Wear OS or Automotive at API 35, or Android TV or XR at API 34.`,
      };
    }
    return { status: "pass", detail: `targetSdk ${Math.min(...values.map((item) => item.value))} or higher.` };
  },

  "play.release.debuggable": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (rel.endsWith("AndroidManifest.xml") && /android:debuggable="true"/.test(text)) {
        problems.push(`${rel}: android:debuggable="true"`);
      }
      if (/\.gradle|\.kts$/.test(rel)) {
        const match = text.match(/release\s*\{[^}]*debuggable\s*=?\s*true/);
        if (match) problems.push(`${rel}:${lineOf(text, match.index)} release debuggable true`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Release is not debuggable." };
  },

  "play.abi.64bit": async (ctx) => {
    const so = ctx.files.filter((file) => file.name.endsWith(".so"));
    if (so.length === 0) return { status: "pass", detail: "No native libraries." };
    const abiOf = (rel) => rel.split("/").find((part) => ["armeabi-v7a", "armeabi", "arm64-v8a", "x86", "x86_64"].includes(part));
    const abis = new Set(so.map((file) => abiOf(file.rel)).filter(Boolean));
    const needs64 = [...abis].some((abi) => abi === "armeabi-v7a" || abi === "armeabi" || abi === "x86");
    if (needs64 && !abis.has("arm64-v8a")) {
      return { status: "fail", detail: `Native ABIs: ${[...abis].join(", ")}. Add arm64-v8a.` };
    }
    return { status: "pass", detail: `Native ABIs: ${[...abis].join(", ") || "unscoped"}.` };
  },

  "play.permissions.restricted": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
      for (const name of RESTRICTED_PERMISSIONS) {
        if (text.includes(name)) problems.push(`${rel}: ${name}`);
      }
      if (text.includes("android.accessibilityservice.AccessibilityService")) {
        problems.push(`${rel}: AccessibilityService`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No restricted permission found in the main manifest." };
  },

  "play.permissions.contacts-picker": async (ctx) => {
    const problems = manifestPermission(ctx, "android.permission.READ_CONTACTS");
    if (problems.length) return { status: "fail", detail: `${joinProblems(problems)}: use the Android Contact Picker unless broad contacts access is core (from 27 January 2027), or attest the core need and declaration.` };
    return { status: "pass", detail: "READ_CONTACTS is not declared." };
  },

  "play.permissions.location-scope": async (ctx) => {
    const problems = manifestPermission(ctx, "android.permission.ACCESS_FINE_LOCATION");
    if (problems.length) return { status: "fail", detail: `${joinProblems(problems)}: precise location needs minimum-scope justification and a Play Console declaration from 27 January 2027, or attest it.` };
    return { status: "pass", detail: "ACCESS_FINE_LOCATION is not declared." };
  },

  "play.permissions.call-log-verification": async (ctx) => {
    const problems = manifestPermission(ctx, "android.permission.READ_CALL_LOG");
    if (problems.length) return { status: "fail", detail: `${joinProblems(problems)}: phone-call account verification stops being a permitted READ_CALL_LOG use on 27 January 2027; attest a permitted use or remove it.` };
    return { status: "pass", detail: "READ_CALL_LOG is not declared." };
  },

  "play.billing.library": async (ctx) => {
    const problems = [];
    const pattern = /com\.android\.billingclient:billing(?:-ktx)?:(\d+)\.(\d+)(?:\.(\d+))?/g;
    for (const [rel, text] of ctx.texts) {
      for (const match of text.matchAll(pattern)) {
        const major = Number(match[1]);
        if (major < 8) problems.push(`${rel}:${lineOf(text, match.index)} billing ${match[1]}.${match[2]}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No Play Billing dependency older than 8." };
  },

  "play.backup.sensitive": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
      if (/android:allowBackup="true"/.test(text)
        && !/android:fullBackupContent=/.test(text)
        && !/android:dataExtractionRules=/.test(text)) {
        problems.push(`${rel}: allowBackup is true without backup rules`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No unrestricted explicit backup." };
  },

  "play.data.encryption-transit": async (ctx) => {
    const problems = [];
    const httpPattern = /http:\/\/[^\s'"<>)\\]+/g;
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (rel.endsWith("AndroidManifest.xml") && /android:usesCleartextTraffic="true"/.test(text)) {
        problems.push(`${rel}: android:usesCleartextTraffic="true"`);
      }
      if (/network[_-]?security[_-]?config/i.test(rel) && /cleartextTrafficPermitted="true"/.test(text)) {
        problems.push(`${rel}: cleartextTrafficPermitted="true"`);
      }
      if (!/\.(kt|kts|java|xml|properties|json)$/.test(rel)) continue;
      for (const match of text.matchAll(httpPattern)) {
        const url = match[0];
        if (/^http:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|www\.w3\.org|schemas\.android\.com|www\.apple\.com|ns\.adobe\.com)/.test(url)) continue;
        problems.push(`${rel}:${lineOf(text, match.index)} ${url.slice(0, 80)}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No cleartext permission or plain http endpoint found." };
  },

  "play.data.permission-signals": async (ctx) => {
    const signals = {
      "android.permission.ACCESS_FINE_LOCATION": "precise location",
      "android.permission.ACCESS_COARSE_LOCATION": "approximate location",
      "android.permission.CAMERA": "photos and videos",
      "android.permission.RECORD_AUDIO": "voice or sound recordings",
      "android.permission.READ_CONTACTS": "contacts",
      "android.permission.READ_CALENDAR": "calendar events",
      "android.permission.BODY_SENSORS": "health and fitness info",
    };
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
      for (const [name, type] of Object.entries(signals)) {
        if (text.includes(name)) problems.push(`${rel}: ${name} maps to ${type}`);
      }
    }
    if (problems.length) {
      return {
        status: "fail",
        detail: `${joinProblems(problems)}\nAttest pass only when each type is declared in the Data safety form or the data never leaves the device.`,
      };
    }
    return { status: "pass", detail: "No sensitive permission signal in the main manifest." };
  },

  "samsung.target.api": async (ctx) => {
    const targets = [];
    const mins = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (!/gradle|xml|kts|properties/.test(rel)) continue;
      for (const match of text.matchAll(/targetSdk(?:Version)?\s*=?\s*(\d+)/g)) {
        targets.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
      for (const match of text.matchAll(/android:targetSdkVersion="(\d+)"/g)) {
        targets.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
      for (const match of text.matchAll(/minSdk(?:Version)?\s*=?\s*(\d+)/g)) {
        mins.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
      for (const match of text.matchAll(/android:minSdkVersion="(\d+)"/g)) {
        mins.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
    }
    const values = targets.length ? targets : mins;
    if (values.length === 0) {
      return {
        status: "fail",
        detail: "No numeric targetSdk or minSdk. Galaxy Store registration needs API 26 or higher.",
      };
    }
    const low = values.filter((item) => item.value < 26);
    if (low.length) {
      return {
        status: "fail",
        detail: low.map((item) => `${item.rel}:${item.line} declares API ${item.value}`).join("\n"),
      };
    }
    return { status: "pass", detail: `Declared API level ${Math.min(...values.map((item) => item.value))} or higher.` };
  },
  "samsung.release.debuggable": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (rel.endsWith("AndroidManifest.xml") && /android:debuggable="true"/.test(text)) {
        problems.push(`${rel}: android:debuggable="true"`);
      }
      if (/\.gradle|\.kts$/.test(rel)) {
        const match = text.match(/release\s*\{[^}]*debuggable\s*=?\s*true/);
        if (match) problems.push(`${rel}:${lineOf(text, match.index)} release debuggable true`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Release is not debuggable." };
  },
  "samsung.install.packages": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
      if (text.includes("android.permission.REQUEST_INSTALL_PACKAGES")) {
        problems.push(`${rel}: android.permission.REQUEST_INSTALL_PACKAGES`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No install-packages permission in the main manifest." };
  },
  "samsung.iap.billing-permission": async (ctx) => {
    let usesIap = false;
    let declaresBilling = false;
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (/com\.samsung\.android\.iap|IapHelper/.test(text)) usesIap = true;
      if (rel.endsWith("AndroidManifest.xml") && text.includes("com.samsung.android.iap.permission.BILLING")) {
        declaresBilling = true;
      }
    }
    if (usesIap && !declaresBilling) {
      return {
        status: "fail",
        detail: "Samsung IAP code is present and no AndroidManifest.xml declares com.samsung.android.iap.permission.BILLING.",
      };
    }
    return {
      status: "pass",
      detail: usesIap ? "Samsung IAP billing permission is declared." : "No Samsung IAP code found.",
    };
  },
  "macos.signing.developer-id": async (ctx) => {
    const problems = [];
    let developerId = false;
    for (const [rel, text] of ctx.texts) {
      if (!/\.(pbxproj|xcconfig|sh|zsh|bash|yml|yaml|txt|json)$/.test(rel)) continue;
      if (/Developer ID (Application|Installer)/.test(text)) developerId = true;
      for (const match of text.matchAll(/CODE_SIGN_IDENTITY[^=\n]*=\s*"?([^";\n]+)"?/g)) {
        const identity = match[1].trim();
        if (/^(Apple Development|Mac Distribution|3rd Party Mac Developer|iPhone|Apple Distribution|-)/.test(identity)) {
          problems.push(`${rel}:${lineOf(text, match.index)} CODE_SIGN_IDENTITY is ${identity}`);
        }
      }
      for (const match of text.matchAll(/codesign\b[^\n]*--sign\s+(?:"([^"]+)"|'([^']+)'|(\S+))/g)) {
        const identity = match[1] || match[2] || match[3];
        if (identity === "-" || /^(Apple Development|Mac Distribution|3rd Party Mac Developer)/.test(identity)) {
          problems.push(`${rel}:${lineOf(text, match.index)} codesign --sign ${identity}`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    if (!developerId) {
      return { status: "fail", detail: "No Developer ID Application or Developer ID Installer identity found in the project or release scripts. Attest with the Authority line from codesign -dv if Xcode automatic signing supplies it." };
    }
    return { status: "pass", detail: "Release signing names a Developer ID identity." };
  },
  "macos.hardened-runtime.enabled": async (ctx) => {
    let enabled = false;
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (/ENABLE_HARDENED_RUNTIME\s*=\s*YES/.test(text)) enabled = true;
      if (/--options[= ]runtime\b/.test(text)) enabled = true;
      for (const match of text.matchAll(/ENABLE_HARDENED_RUNTIME\s*=\s*NO/g)) {
        problems.push(`${rel}:${lineOf(text, match.index)} ENABLE_HARDENED_RUNTIME = NO`);
      }
    }
    if (enabled && problems.length === 0) return { status: "pass", detail: "Hardened Runtime is enabled in the project or release script." };
    if (problems.length && !enabled) return { status: "fail", detail: joinProblems(problems) };
    if (problems.length) return { status: "fail", detail: `${joinProblems(problems)}\nOne target disables Hardened Runtime while another enables it. Attest only if the disabled target is not shipped.` };
    return { status: "fail", detail: "No ENABLE_HARDENED_RUNTIME = YES or codesign --options runtime found. Attest with codesign -dv output showing the runtime flag if the setting lives outside the repo." };
  },
  "macos.entitlements.get-task-allow": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!/\.(entitlements|plist)$/.test(rel)) continue;
      const pattern = /<key>com\.apple\.security\.get-task-allow<\/key>\s*<(true)\s*\/>/g;
      for (const match of text.matchAll(pattern)) {
        problems.push(`${rel}:${lineOf(text, match.index)} com.apple.security.get-task-allow is true`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No entitlements file enables get-task-allow." };
  },
  "macos.entitlements.exceptions": async (ctx) => {
    const exceptions = [
      "com.apple.security.cs.allow-unsigned-executable-memory",
      "com.apple.security.cs.disable-library-validation",
      "com.apple.security.cs.allow-dyld-environment-variables",
      "com.apple.security.cs.disable-executable-memory-protection",
    ];
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!/\.(entitlements|plist)$/.test(rel)) continue;
      for (const key of exceptions) {
        const pattern = new RegExp(`<key>${key.replaceAll(".", "\\.")}</key>\\s*<true\\s*/>`);
        const match = pattern.exec(text);
        if (match) problems.push(`${rel}:${lineOf(text, match.index)} ${key} is true`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No broad Hardened Runtime exception is enabled." };
  },
  "macos.bundle.info": async (ctx) => {
    const plists = [...ctx.texts.entries()].filter(([rel]) => rel.endsWith("Info.plist"));
    if (plists.length === 0) {
      return { status: "fail", detail: "No Info.plist found. Attest naming the non-app deliverable (command-line tool, installer package) if this is not an app bundle." };
    }
    const problems = [];
    for (const [rel, text] of plists) {
      const map = plistStringMap(text);
      if (!map.get("CFBundleIdentifier")) problems.push(`${rel}: CFBundleIdentifier is missing`);
      if (!map.get("CFBundleShortVersionString") && !map.get("CFBundleVersion")) {
        problems.push(`${rel}: CFBundleShortVersionString and CFBundleVersion are both missing`);
      }
      const minimum = map.get("LSMinimumSystemVersion");
      if (!minimum) problems.push(`${rel}: LSMinimumSystemVersion is missing`);
      else {
        const [major, minor = 0] = minimum.split(".").map(Number);
        if (!(major > 10 || (major === 10 && minor >= 9))) {
          problems.push(`${rel}: LSMinimumSystemVersion ${minimum} is below the macOS 10.9 SDK floor`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Bundle identifier, version, and minimum macOS are declared." };
  },
  "macos.notarization.workflow": async (ctx) => {
    let submit = false;
    let staple = false;
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!/\.(sh|zsh|bash|yml|yaml|txt|json|mjs|js)$/.test(rel)) continue;
      if (/notarytool\s+submit/.test(text)) submit = true;
      if (/stapler\s+staple/.test(text)) staple = true;
      for (const match of text.matchAll(/altool[^\n]*--notarize-app/g)) {
        problems.push(`${rel}:${lineOf(text, match.index)} altool --notarize-app is the deprecated notarization path; use notarytool`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    if (submit && staple) return { status: "pass", detail: "Release workflow submits with notarytool and staples the ticket." };
    const missing = [!submit && "notarytool submit", !staple && "stapler staple"].filter(Boolean).join(" and ");
    return { status: "fail", detail: `No ${missing} found in release scripts or CI config. Attest naming where the notarization workflow lives.` };
  },
  "amazon.target.api": async (ctx) => {
    const values = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (!/gradle|xml|kts|properties/.test(rel)) continue;
      for (const match of text.matchAll(/targetSdk(?:Version)?\s*=?\s*(\d+)/g)) {
        values.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
      for (const match of text.matchAll(/android:targetSdkVersion="(\d+)"/g)) {
        values.push({ rel, value: Number(match[1]), line: lineOf(text, match.index) });
      }
    }
    if (values.length === 0) {
      return {
        status: "fail",
        detail: "No numeric targetSdk or targetSdkVersion. Fire OS 16 needs API 36; older Fire OS versions need less.",
      };
    }
    const low = values.filter((item) => item.value < 36);
    if (low.length) {
      return {
        status: "fail",
        detail: `${low.map((item) => `${item.rel}:${item.line} targets API ${item.value}`).join("\n")}\nFire OS 16 needs API 36, Fire OS 14 needs API 34, Fire OS 8 needs API 30, Fire OS 7 needs API 28, Fire OS 6 needs API 25. Attest pass only when this binary targets Fire OS versions whose minimum it meets.`,
      };
    }
    return { status: "pass", detail: `targetSdk ${Math.min(...values.map((item) => item.value))} or higher.` };
  },
  "amazon.version.declared": async (ctx) => {
    let versionName = "";
    let versionCode = false;
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (!/gradle|xml|kts|properties/.test(rel)) continue;
      const nameMatch = text.match(/android:versionName="([^"]*)"/) || text.match(/versionName\s*=?\s*"([^"]*)"/);
      if (nameMatch && !versionName) versionName = nameMatch[1];
      if (/android:versionCode="\d+"/.test(text) || /versionCode\s*=?\s*\d+/.test(text)) versionCode = true;
    }
    const problems = [];
    if (!versionName) problems.push("No versionName declared in the manifest or Gradle files.");
    else if (versionName.length >= 50) problems.push(`versionName is ${versionName.length} characters; the Appstore needs fewer than 50.`);
    if (!versionCode) problems.push("No numeric versionCode declared in the manifest or Gradle files.");
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: `versionName "${versionName}" and a versionCode are declared.` };
  },
  "amazon.gms.dependence": async (ctx) => {
    const problems = [];
    const patterns = [
      { name: "Play Billing dependency", re: /com\.android\.billingclient:billing/ },
      { name: "Google Play services dependency", re: /com\.google\.android\.gms:/ },
      { name: "Google Play services meta-data", re: /com\.google\.android\.gms\.version/ },
    ];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel)) continue;
      if (!/gradle|kts|xml|properties/.test(rel)) continue;
      for (const pattern of patterns) {
        const match = pattern.re.exec(text);
        if (match) problems.push(`${rel}:${lineOf(text, match.index)} ${pattern.name}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No Play Billing or Google Play services dependency found." };
  },
  "amazon.native.64bit": async (ctx) => {
    const so = ctx.files.filter((file) => file.name.endsWith(".so"));
    if (so.length === 0) return { status: "pass", detail: "No native libraries." };
    const namesIn = (abi) => new Set(
      so.filter((file) => file.rel.split("/").includes(abi)).map((file) => file.name),
    );
    const arm64 = namesIn("arm64-v8a");
    const problems = [];
    for (const abi of ["armeabi-v7a", "armeabi"]) {
      for (const name of namesIn(abi)) {
        if (!arm64.has(name)) problems.push(`${name} has a ${abi} build and no arm64-v8a build`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Every 32-bit native library has an arm64-v8a counterpart." };
  },
  "amazon.manifest.legacy": async (ctx) => {
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (!rel.endsWith("AndroidManifest.xml") || debugPath(rel)) continue;
      if (text.includes("<uses-amzn-sdk")) problems.push(`${rel}: uses-amzn-sdk`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No legacy uses-amzn-sdk tag." };
  },
  "ms.package.identity": async (ctx) => {
    const manifests = windowsManifests(ctx);
    if (manifests.length === 0) return noWindowsManifest();
    const problems = [];
    for (const item of manifests) {
      const identity = xmlTag(item.text, "Identity");
      if (!xmlAttr(identity, "Name")) problems.push(`${item.rel}: Identity Name is missing`);
      if (!xmlAttr(identity, "Publisher")) problems.push(`${item.rel}: Identity Publisher is missing`);
      if (!xmlAttr(identity, "Version")) problems.push(`${item.rel}: Identity Version is missing`);
      if (!xmlText(item.text, "DisplayName")) problems.push(`${item.rel}: Properties DisplayName is missing`);
      if (!xmlText(item.text, "PublisherDisplayName")) problems.push(`${item.rel}: Properties PublisherDisplayName is missing`);
      const app = xmlTag(item.text, "Application");
      if (!app) problems.push(`${item.rel}: no Application element`);
      else if (!xmlAttr(app, "Executable") && !xmlAttr(app, "EntryPoint")) {
        problems.push(`${item.rel}: Application has neither Executable nor EntryPoint`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: manifests.map((item) => item.rel).join(", ") };
  },
  "ms.package.version": async (ctx) => {
    const manifests = windowsManifests(ctx);
    if (manifests.length === 0) return noWindowsManifest();
    const problems = [];
    for (const item of manifests) {
      const version = xmlAttr(xmlTag(item.text, "Identity"), "Version");
      const parts = version.split(".");
      if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) {
        problems.push(`${item.rel}: version "${version}" is not four numeric parts`);
        continue;
      }
      const nums = parts.map(Number);
      if (nums[0] === 0) problems.push(`${item.rel}: version ${version} starts with 0`);
      if (nums.some((num) => num > 65535)) problems.push(`${item.rel}: version ${version} has a part above 65535`);
      if (nums[3] !== 0) problems.push(`${item.rel}: version ${version} does not end in .0, which the Store reserves`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Package version follows Store numbering." };
  },
  "ms.package.assets": async (ctx) => {
    const manifests = windowsManifests(ctx);
    if (manifests.length === 0) return noWindowsManifest();
    const problems = [];
    for (const item of manifests) {
      const named = new Set();
      const logo = xmlText(item.text, "Logo");
      if (logo) named.add(logo);
      const visual = xmlTag(item.text, "VisualElements");
      for (const attr of ["Square150x150Logo", "Square44x44Logo", "Wide310x150Logo", "Square310x310Logo", "LockScreenLogo"]) {
        const value = xmlAttr(visual, attr);
        if (value) named.add(value);
      }
      if (named.size === 0) {
        problems.push(`${item.rel}: no Logo or VisualElements image is named`);
        continue;
      }
      const fileRels = ctx.files.map((file) => file.rel);
      for (const asset of named) {
        const clean = asset.replaceAll("\\", "/");
        const stem = clean.replace(/\.[^.]+$/, "");
        const found = fileRels.some((rel) => {
          const local = item.dir && rel.startsWith(`${item.dir}/`) ? rel.slice(item.dir.length + 1) : rel;
          return local === clean || local.startsWith(`${stem}.scale-`) || local.startsWith(`${stem}.targetsize-`);
        });
        if (!found) problems.push(`${item.rel}: asset ${clean} is not in the project`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Manifest logo assets exist." };
  },
  "ms.capabilities.restricted": async (ctx) => {
    const manifests = windowsManifests(ctx);
    if (manifests.length === 0) return noWindowsManifest();
    const declared = [];
    for (const item of manifests) {
      for (const match of item.text.matchAll(/<(?:[A-Za-z0-9]+:)?Capability\b[^>]*\bName\s*=\s*"([^"]+)"/g)) {
        if (match[0].includes("rescap:") || /^(runFullTrust|broadFileSystemAccess|allowElevation|unvirtualizedResources|packagedServices|localSystemServices|appLicensing|remoteSystem|inputInjectionBrokered|networkingVpnProvider|smbios|packageQuery|packageManagement|packageWriteRedirectionCompatibilityShim|storeLicenseManagement|appDiagnostics|appBroadcastServices|extendedBackgroundTaskTime|extendedExecutionUnconstrained|extendedExecutionCritical|confirmAppClose|oemPublic|oemDeployment|deviceManagement|deviceManagementWapSecurityPolicies|deviceManagementDmAccount|deviceManagementFoundation|dualSimTiles|enterpriseDataPolicy|enterpriseDeviceLockdown|previewUiComposition|previewStore|uiAutomation|userSystemId|graphicsCaptureProgrammatic|graphicsCaptureWithoutBorder|accessoryManager|screenDuplication|systemAIModels)$/.test(match[1])) {
          declared.push(`${item.rel}: ${match[1]}`);
        }
      }
    }
    if (declared.length) {
      return { status: "fail", detail: `Restricted capabilities need a Submission options explanation: ${joinProblems(declared)}` };
    }
    return { status: "pass", detail: "No restricted capability is declared." };
  },
  "vscode.manifest.required": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const { json } = item;
      if (typeof json.name !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(json.name)) {
        problems.push(`${item.rel}: name must be all lowercase with no spaces`);
      }
      if (typeof json.version !== "string" || !/^\d+\.\d+\.\d+$/.test(json.version)) {
        problems.push(`${item.rel}: version must be major.minor.patch, got ${JSON.stringify(json.version)}`);
      }
      if (typeof json.publisher !== "string" || !json.publisher.trim()) {
        problems.push(`${item.rel}: publisher is missing`);
      }
      const engine = json.engines?.vscode;
      if (typeof engine !== "string" || !engine.trim() || engine.trim() === "*") {
        problems.push(`${item.rel}: engines.vscode must be a bounded range, not *`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: exts.map((item) => `${item.json.publisher}.${item.json.name}@${item.json.version}`).join(", ") };
  },

  "vscode.manifest.entry": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const { json } = item;
      const entries = [json.main, json.browser].filter((value) => typeof value === "string" && value);
      const contributes = json.contributes && typeof json.contributes === "object" ? json.contributes : {};
      const pack = Array.isArray(json.extensionPack) && json.extensionPack.length > 0;
      if (entries.length === 0 && Object.keys(contributes).length === 0 && !pack) {
        problems.push(`${item.rel}: no main, browser, contributes, or extensionPack`);
      }
      for (const entry of entries) {
        const clean = entry.replace(/^\.\//, "");
        const candidates = /\.[a-z]+$/i.test(clean) ? [clean] : [clean, `${clean}.js`, `${clean}.cjs`, `${clean}.mjs`];
        // The walker skips build-output directories (out/, dist/, build/),
        // so an entry point there cannot be verified from the file list.
        const inBuildOutput = ["out", "dist", "build"].includes(clean.split("/")[0]);
        if (!inBuildOutput && !candidates.some((candidate) => existsExact(ctx, item.dir, candidate).ok)) {
          problems.push(`${item.rel}: entry point ${entry} is not in the package`);
        }
      }
      for (const key of ["grammars", "snippets", "themes", "iconThemes", "languages"]) {
        for (const entry of Array.isArray(contributes[key]) ? contributes[key] : []) {
          if (typeof entry?.path !== "string") continue;
          const found = existsExact(ctx, item.dir, entry.path.replace(/^\.\//, ""));
          if (!found.ok) problems.push(`${item.rel}: contributes.${key} ${found.reason}`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Entry points and contribution paths exist." };
  },

  "vscode.api.proposed": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = exts
      .filter((item) => Array.isArray(item.json.enabledApiProposals) && item.json.enabledApiProposals.length > 0)
      .map((item) => `${item.rel}: enabledApiProposals ${item.json.enabledApiProposals.join(", ")}`);
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No proposed API is enabled." };
  },

  "vscode.package.vscodeignore": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const rel = item.dir ? `${item.dir}/.vscodeignore` : ".vscodeignore";
      const text = ctx.texts.get(rel);
      if (text == null) {
        problems.push(`${item.rel}: no .vscodeignore beside package.json`);
        continue;
      }
      const lines = text.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("#") && !line.startsWith("!"));
      const guarded = [item.json.main, item.json.browser, item.json.icon, "README.md", "LICENSE"]
        .filter((value) => typeof value === "string" && value)
        .map((value) => value.replace(/^\.\//, ""));
      for (const line of lines) {
        if (guarded.some((file) => line === file || line === `/${file}`)) {
          problems.push(`${rel}: ignores ${line}, which the package needs`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: ".vscodeignore is present and keeps runtime files." };
  },

  "vscode.listing.metadata": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const { json } = item;
      if (typeof json.displayName !== "string" || json.displayName.trim().length < 2) {
        problems.push(`${item.rel}: displayName is missing`);
      }
      if (typeof json.description !== "string" || json.description.trim().length < 20) {
        problems.push(`${item.rel}: description is missing or shorter than a sentence`);
      }
      const categories = Array.isArray(json.categories) ? json.categories : [];
      if (categories.length === 0) problems.push(`${item.rel}: categories is empty`);
      for (const category of categories) {
        if (!VSCODE_CATEGORIES.has(category)) problems.push(`${item.rel}: category ${JSON.stringify(category)} is not an allowed value`);
      }
      if (Array.isArray(json.keywords) && json.keywords.length > 30) {
        problems.push(`${item.rel}: ${json.keywords.length} keywords, over the limit of 30`);
      }
      if (json.pricing != null && !["Free", "Trial"].includes(json.pricing)) {
        problems.push(`${item.rel}: pricing must be Free or Trial, got ${JSON.stringify(json.pricing)}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Display name, description, categories, keywords, and pricing are valid." };
  },

  "vscode.listing.icon": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const icon = item.json.icon;
      if (typeof icon !== "string" || !icon) {
        problems.push(`${item.rel}: icon is missing`);
        continue;
      }
      if (/\.svg$/i.test(icon)) {
        problems.push(`${item.rel}: icon ${icon} is an SVG, which vsce will not publish`);
        continue;
      }
      if (!/\.png$/i.test(icon)) problems.push(`${item.rel}: icon ${icon} is not a PNG`);
      const found = existsExact(ctx, item.dir, icon.replace(/^\.\//, ""));
      if (!found.ok) problems.push(`${item.rel}: ${found.reason}`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Icon is a packaged PNG. Confirm it is at least 128x128 pixels." };
  },

  "vscode.listing.readme": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    const imageRe = /!\[[^\]]*\]\(\s*([^)\s]+)|<img\b[^>]*\bsrc\s*=\s*['"]([^'"]+)['"]/gi;
    for (const item of exts) {
      const prefix = item.dir ? `${item.dir}/` : "";
      if (!ctx.texts.has(`${prefix}README.md`)) problems.push(`${item.rel}: README.md is missing at the extension root`);
      for (const name of ["README.md", "CHANGELOG.md"]) {
        const text = ctx.texts.get(`${prefix}${name}`);
        if (text == null) continue;
        for (const match of text.matchAll(imageRe)) {
          const url = match[1] || match[2] || "";
          if (/^http:\/\//i.test(url)) problems.push(`${prefix}${name}: image ${url.slice(0, 80)} is not https`);
          if (/\.svg(\?|#|$)/i.test(url)) problems.push(`${prefix}${name}: image ${url.slice(0, 80)} is an SVG`);
        }
      }
      for (const badge of Array.isArray(item.json.badges) ? item.json.badges : []) {
        const url = typeof badge?.url === "string" ? badge.url : "";
        if (/^http:\/\//i.test(url)) problems.push(`${item.rel}: badge ${url.slice(0, 80)} is not https`);
        if (/\.svg(\?|#|$)/i.test(url)) problems.push(`${item.rel}: badge ${url.slice(0, 80)} is an SVG`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "README.md is present with https, non-SVG images." };
  },

  "vscode.listing.repository": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const repo = typeof item.json.repository === "string" ? item.json.repository : item.json.repository?.url;
      if (typeof repo !== "string" || !/^https:\/\//.test(repo.replace(/^git\+/, ""))) {
        problems.push(`${item.rel}: repository is not an https URL`);
      }
      const prefix = item.dir ? `${item.dir}/` : "";
      const hasLicenseFile = ctx.files.some((file) => file.rel.startsWith(prefix) && /^LICEN[CS]E(\..+)?$/i.test(file.rel.slice(prefix.length)));
      if (!hasLicenseFile && typeof item.json.license !== "string") {
        problems.push(`${item.rel}: no LICENSE file and no license field`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Repository is https and a license is declared." };
  },

  "vscode.trust.capabilities": async (ctx) => {
    const exts = vscodeManifests(ctx);
    if (exts.length === 0) return noVscode();
    const problems = [];
    for (const item of exts) {
      const supported = item.json.capabilities?.untrustedWorkspaces?.supported;
      if (![true, false, "limited"].includes(supported)) {
        problems.push(`${item.rel}: capabilities.untrustedWorkspaces.supported is not declared`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Untrusted-workspace support is declared." };
  },

  "shopify.config.app-url": async (ctx) => {
    const configs = shopifyConfigs(ctx);
    if (configs.length === 0) {
      return { status: "fail", detail: "No shopify.app.toml found. Attest pass only if the app is configured in the Dev Dashboard." };
    }
    const problems = [];
    for (const item of configs) {
      for (const key of ["name", "client_id", "application_url"]) {
        if (!item.top[key]) problems.push(`${item.rel}: ${key} is missing`);
      }
      if (item.top.embedded == null) problems.push(`${item.rel}: embedded is missing`);
      const url = item.top.application_url || "";
      if (url && url !== "https://shopify.dev/apps/default-app-home") {
        problems.push(...shopifyUrlProblems(item.rel, "application_url", url));
      }
      if (item.redirectUrls.length === 0) {
        problems.push(`${item.rel}: [auth] redirect_urls is empty; at least one is required before the app is public`);
      }
      for (const redirect of item.redirectUrls) {
        problems.push(...shopifyUrlProblems(item.rel, "redirect_urls", redirect));
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: configs.map((item) => item.rel).join(", ") };
  },

  "shopify.webhooks.compliance": async (ctx) => {
    const configs = shopifyConfigs(ctx);
    if (configs.length === 0) return { status: "fail", detail: "No shopify.app.toml found." };
    const required = ["customers/data_request", "customers/redact", "shop/redact"];
    const problems = [];
    for (const item of configs) {
      const missing = required.filter((topic) => !item.complianceTopics.includes(topic));
      if (missing.length) problems.push(`${item.rel}: compliance_topics is missing ${missing.join(", ")}`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "All three mandatory compliance topics are subscribed in the config." };
  },

  "shopify.webhooks.uri": async (ctx) => {
    const configs = shopifyConfigs(ctx);
    if (configs.length === 0) return { status: "fail", detail: "No shopify.app.toml found." };
    const problems = [];
    for (const item of configs) {
      if (item.webhookUris.length === 0) problems.push(`${item.rel}: no webhook subscription uri`);
      for (const uri of item.webhookUris) {
        if (!/^(https:\/\/|\/|pubsub:\/\/|arn:aws:events:)/.test(uri)) {
          problems.push(`${item.rel}: webhook uri ${uri} is not https, a relative path, pubsub://, or an EventBridge ARN`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Webhook subscription URIs use a permitted form." };
  },

  "shopify.scopes.sensitive": async (ctx) => {
    const configs = shopifyConfigs(ctx);
    if (configs.length === 0) return { status: "fail", detail: "No shopify.app.toml found." };
    const sensitive = [
      "read_all_orders",
      "write_payment_mandate",
      "write_checkout_extensions_apis",
      "read_advanced_dom_pixel_events",
      "read_checkout_extensions_chat",
    ];
    const problems = [];
    for (const item of configs) {
      const seen = new Set();
      for (const scope of item.scopes) {
        if (seen.has(scope)) problems.push(`${item.rel}: scope ${scope} is declared twice`);
        seen.add(scope);
        if (sensitive.includes(scope)) problems.push(`${item.rel}: ${scope} needs a demonstrated need`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No sensitive scope is declared." };
  },

  "shopify.api.graphql-only": async (ctx) => {
    const problems = [];
    const pattern = /admin\/api\/(?:\d{4}-\d{2}|unstable)\/(?!graphql\.json)[A-Za-z0-9_./-]+/g;
    for (const [rel, text] of ctx.texts) {
      if (!/\.(js|mjs|cjs|ts|tsx|jsx|rb|py|php)$/.test(rel) || debugPath(rel)) continue;
      for (const match of text.matchAll(pattern)) {
        problems.push(`${rel}:${lineOf(text, match.index)} REST Admin API ${match[0].slice(0, 80)}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No REST Admin API call found." };
  },

  "safari.manifest.valid": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      if (![2, 3].includes(item.json.manifest_version)) {
        problems.push(`${item.rel} declares manifest_version ${item.json.manifest_version}`);
      }
      if (!String(item.json.name || "").trim()) problems.push(`${item.rel}: name is missing`);
      if (!String(item.json.version || "").trim()) problems.push(`${item.rel}: version is missing`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: manifests.map((item) => item.rel).join(", ") };
  },

  "safari.manifest.files": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      for (const fileRel of manifestPaths(item.json)) {
        const found = existsExact(ctx, item.dir, fileRel);
        if (!found.ok) problems.push(`${item.rel}: ${found.reason}`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Referenced files exist with matching case." };
  },

  "safari.code.remote": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    const scriptSrc = /<script\b[^>]*\bsrc\s*=\s*['"](?:https?:)?\/\/[^'"]+/gi;
    const remoteImport = /\bimport\s*(?:[^'"]*from\s*)?\(?\s*['"]https?:\/\/[^'"]+/gi;
    const importScripts = /importScripts\s*\(\s*['"]https?:\/\/[^'"]+/gi;
    for (const item of manifests) {
      const csp = JSON.stringify(item.json.content_security_policy || "");
      if (/https?:\/\//.test(csp)) problems.push(`${item.rel}: content_security_policy allows a remote origin`);
      for (const [rel, text] of ctx.texts) {
        if (!under(item.dir, rel)) continue;
        for (const match of text.matchAll(scriptSrc)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote script ${match[0].slice(0, 120)}`);
        }
        for (const match of text.matchAll(remoteImport)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote import`);
        }
        for (const match of text.matchAll(importScripts)) {
          problems.push(`${rel}:${lineOf(text, match.index)} remote importScripts`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No remote script URL in the extension." };
  },

  "safari.permissions.host": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const hosts = [
        ...(item.json.host_permissions || []),
        ...(item.json.permissions || []),
      ];
      for (const host of hosts) {
        if (typeof host === "string" && BROAD_HOSTS.has(host)) {
          problems.push(`${item.rel}: ${host} is requested up front; move it to optional_host_permissions`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No all-sites host pattern is requested up front." };
  },

  "safari.permissions.unused": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const declared = [
        ...(item.json.permissions || []),
        ...(item.json.optional_permissions || []),
      ].filter((name) => typeof name === "string" && PERMISSION_NEEDLES[name]);
      const { blob } = textsUnder(ctx, item.dir, "manifest.json");
      for (const name of declared) {
        const needle = new RegExp(PERMISSION_NEEDLES[name].source.replace("chrome", "(?:chrome|browser)"));
        if (!needle.test(blob)) {
          problems.push(`${item.rel}: ${name} is declared and not called`);
        }
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Declared API permissions that this scan knows are called." };
  },

  "safari.background.nonpersistent": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const bg = item.json.background || {};
      if (bg.service_worker) continue;
      if ((bg.page || (bg.scripts || []).length > 0) && bg.persistent !== false) {
        problems.push(`${item.rel}: background is persistent; set persistent to false or use a service worker`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Background is non-persistent, a service worker, or absent." };
  },

  "safari.native-messaging.handler": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const declared = manifests.some((item) => (item.json.permissions || []).includes("nativeMessaging"));
    const sends = [...ctx.texts.values()].some((text) => /sendNativeMessage/.test(text));
    if (!declared && !sends) return { status: "pass", detail: "Native messaging is not used." };
    const handler = [...ctx.texts.entries()].some(([rel, text]) => /SafariWebExtensionHandler/.test(text) && !rel.endsWith(".json"));
    if (handler) return { status: "pass", detail: "A SafariWebExtensionHandler exists in the project." };
    return { status: "fail", detail: "nativeMessaging is declared or sendNativeMessage is called, but no SafariWebExtensionHandler was found. Attest naming where the handler lives if it is outside this folder." };
  },

  "safari.manifest.metadata": async (ctx) => {
    const manifests = chromeManifests(ctx);
    if (manifests.length === 0) return noManifest();
    const problems = [];
    for (const item of manifests) {
      const description = String(item.json.description || "").trim();
      if (description.length < 40) {
        problems.push(`${item.rel}: description is shorter than a sentence (${description.length} characters)`);
      }
      const icons = item.json.icons && typeof item.json.icons === "object" ? Object.values(item.json.icons) : [];
      if (icons.length === 0) problems.push(`${item.rel}: icons is missing`);
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "Description and icon are present." };
  },
  "ship.scan.complete": async (ctx) => {
    if (ctx.truncated) {
      return { status: "fail", detail: `Stopped after ${ctx.files.length} files. Narrow the path you scan.` };
    }
    return { status: "pass", detail: `Read ${ctx.files.length} files.` };
  },

  "ship.secrets.clear": async (ctx) => {
    const rules = [
      { name: "AWS access key", re: /AKIA[0-9A-Z]{16}/ },
      { name: "private key", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
      { name: "Stripe secret key", re: /\b[sr]k_(?:live|test)_[0-9A-Za-z]{8,}/ },
    ];
    const problems = [];
    for (const [rel, text] of ctx.texts) {
      if (debugPath(rel) && /\/(test|tests)\//.test(rel)) continue;
      for (const rule of rules) {
        const match = rule.re.exec(text);
        rule.re.lastIndex = 0;
        if (!match) continue;
        problems.push(`${rel}:${lineOf(text, match.index)} ${rule.name} (${match[0].slice(0, 4)}…)`);
      }
    }
    if (problems.length) return { status: "fail", detail: joinProblems(problems) };
    return { status: "pass", detail: "No live secret pattern found." };
  },
};

function httpFindings(ctx, dirs) {
  const problems = [];
  const pattern = /http:\/\/[^\s'")<>]+/g;
  for (const [rel, text] of ctx.texts) {
    if (!dirs.some((dir) => under(dir, rel))) continue;
    for (const match of text.matchAll(pattern)) {
      const url = match[0];
      if (/^http:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|www\.w3\.org|schemas\.android\.com|www\.apple\.com|ns\.adobe\.com)/.test(url)) {
        continue;
      }
      problems.push(`${rel}:${lineOf(text, match.index)} ${url.slice(0, 80)}`);
    }
  }
  if (problems.length) return { status: "fail", detail: joinProblems(problems) };
  return { status: "pass", detail: "No plain http URL found." };
}

const appleSourceExt = /\.(swift|m|mm|h|plist|storyboard|strings)$/;

function appleSources(ctx) {
  return [...ctx.texts.entries()].filter(([rel]) => appleSourceExt.test(rel) && !debugPath(rel));
}

function hasAppleProject(ctx) {
  return ctx.files.some((file) => file.rel.includes(".xcodeproj/") || file.rel.includes(".xcworkspace/"));
}

function plistStringMap(text) {
  const map = new Map();
  const stringRe = /<key>([^<]+)<\/key>\s*<string>([^<]*)<\/string>/g;
  for (const match of text.matchAll(stringRe)) map.set(match[1], match[2]);
  return map;
}

function purposeMap(ctx) {
  const map = new Map();
  for (const [rel, text] of ctx.texts) {
    if (rel.endsWith("Info.plist")) {
      for (const [key, value] of plistStringMap(text)) map.set(key, value);
    }
    if (rel.endsWith("app.json")) {
      const json = parseJson(text);
      const info = json?.expo?.ios?.infoPlist || json?.ios?.infoPlist;
      if (info && typeof info === "object") {
        for (const [key, value] of Object.entries(info)) {
          if (typeof value === "string") map.set(key, value);
        }
      }
    }
  }
  return map;
}

const USAGE_RULES = [
  { keys: ["NSCameraUsageDescription"], re: /\bAVCapture(Device|Session|PhotoOutput)\b/, label: "camera" },
  { keys: ["NSMicrophoneUsageDescription"], re: /\bAVAudioRecorder\b|\brequestRecordPermission\b/, label: "microphone" },
  { keys: ["NSCameraUsageDescription", "NSPhotoLibraryUsageDescription"], re: /\bUIImagePickerController\b/, label: "image picker" },
  { keys: ["NSPhotoLibraryUsageDescription"], re: /\bPHPhotoLibrary\b|\bPHPickerViewController\b|\bPHAsset\b/, label: "photo library" },
  { keys: ["NSLocationWhenInUseUsageDescription"], re: /\bCLLocationManager\b/, label: "location" },
  { keys: ["NSLocationAlwaysAndWhenInUseUsageDescription"], re: /\brequestAlwaysAuthorization\b/, label: "always location" },
  { keys: ["NSContactsUsageDescription"], re: /\bCNContactStore\b/, label: "contacts" },
  { keys: ["NSCalendarsUsageDescription"], re: /\bEKEventStore\b/, label: "calendar" },
  { keys: ["NSBluetoothAlwaysUsageDescription"], re: /\bCBCentralManager\b|\bCBPeripheralManager\b/, label: "bluetooth" },
  { keys: ["NSFaceIDUsageDescription"], re: /\bLAContext\b/, label: "Face ID" },
  { keys: ["NSUserTrackingUsageDescription"], re: /\bATTrackingManager\b/, label: "tracking" },
  { keys: ["NSMotionUsageDescription"], re: /\bCMMotionManager\b/, label: "motion" },
  { keys: ["NSSpeechRecognitionUsageDescription"], re: /\bSFSpeechRecognizer\b/, label: "speech recognition" },
];

const REQUIRED_REASON_APIS = [
  { category: "NSPrivacyAccessedAPICategoryUserDefaults", re: /\bUserDefaults\b/ },
  { category: "NSPrivacyAccessedAPICategorySystemBootTime", re: /\bsystemUptime\b/ },
  { category: "NSPrivacyAccessedAPICategoryDiskSpace", re: /\bvolumeAvailableCapacity\b|\bsystemFreeSize\b/ },
  { category: "NSPrivacyAccessedAPICategoryActiveKeyboards", re: /\bactiveInputModes\b/ },
  { category: "NSPrivacyAccessedAPICategoryFileTimestamp", re: /\bNSURLContentModificationDateKey\b|\bNSFileModificationDate\b|\battributesOfItem\(atPath/ },
];

function localhostFindings(ctx, extRe) {
  const problems = [];
  const pattern = /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/g;
  for (const [rel, text] of ctx.texts) {
    if (!extRe.test(rel) || debugPath(rel)) continue;
    for (const match of text.matchAll(pattern)) {
      problems.push(`${rel}:${lineOf(text, match.index)} ${match[0]}`);
    }
  }
  if (problems.length) return { status: "fail", detail: joinProblems(problems) };
  return { status: "pass", detail: "No localhost URL in release sources." };
}

export const autoIds = Object.keys(autoChecks);

function tomlString(text, key) {
  const match = text.match(new RegExp(`^\\s*${key}\\s*=\\s*"([^"]*)"`, "m"));
  return match ? match[1] : "";
}

function tomlArray(text, key) {
  const values = [];
  const pattern = new RegExp(`${key}\\s*=\\s*\\[([^\\]]*)\\]`, "g");
  for (const match of text.matchAll(pattern)) {
    for (const item of match[1].matchAll(/"([^"]+)"/g)) values.push(item[1]);
  }
  return values;
}

function shopifyConfigs(ctx) {
  const found = [];
  for (const [rel, text] of ctx.texts) {
    if (!/^shopify\.app(\..+)?\.toml$/.test(path.posix.basename(rel))) continue;
    const topText = text.split(/^\s*\[/m)[0];
    const embedded = topText.match(/^\s*embedded\s*=\s*(true|false)/m);
    const scopes = tomlString(text, "scopes").split(",").map((scope) => scope.trim()).filter(Boolean);
    found.push({
      rel,
      top: {
        name: tomlString(topText, "name"),
        client_id: tomlString(topText, "client_id"),
        application_url: tomlString(topText, "application_url"),
        embedded: embedded ? embedded[1] === "true" : null,
      },
      redirectUrls: tomlArray(text, "redirect_urls"),
      complianceTopics: tomlArray(text, "compliance_topics"),
      webhookUris: [...text.matchAll(/^\s*uri\s*=\s*"([^"]*)"/gm)].map((match) => match[1]),
      scopes: [...scopes, ...tomlArray(text, "optional_scopes")],
    });
  }
  found.sort((a, b) => a.rel.localeCompare(b.rel));
  return found;
}

function shopifyUrlProblems(rel, key, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return [`${rel}: ${key} ${value} is not a valid URL`];
  }
  const problems = [];
  if (url.protocol !== "https:") problems.push(`${rel}: ${key} ${value} is not https`);
  if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) {
    problems.push(`${rel}: ${key} points at ${url.hostname}, not a production host`);
  }
  if (/shopify|example/i.test(url.hostname)) {
    problems.push(`${rel}: ${key} domain ${url.hostname} must not include Shopify or Example`);
  }
  return problems;
}

