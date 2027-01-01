import { groupedChecks } from "./groups.js";

export const platforms = [
  {
    file: "chrome-web-store.md",
    skill: "checking-chrome-web-store",
    store: "chrome",
    flag: "chrome",
    title: "Chrome Web Store",
    description: "Checks a Chrome extension against Chrome Web Store rules before upload. Use when the user is about to submit, publish, or upload to the Chrome Web Store, or asks for a Chrome extension compliance check.",
    refuse: "Do not call the Chrome Web Store publish API or submit the item in the dashboard while the verdict is BLOCKED.",
    look: "Read manifest.json, the files it names, and the privacy tab in the dashboard.",
  },
  {
    file: "firefox-add-ons.md",
    skill: "checking-firefox-add-ons",
    store: "firefox",
    flag: "firefox",
    title: "Firefox Add-ons",
    description: "Checks a Firefox add-on against addons.mozilla.org policy before upload. Use when the user is about to submit, sign, or upload to Firefox Add-ons or AMO, or asks for a Firefox or add-on compliance check.",
    refuse: "Do not submit the add-on to addons.mozilla.org or request signing while the verdict is BLOCKED.",
    look: "Read manifest.json, including browser_specific_settings.gecko, and the notes for reviewers.",
  },
  {
    file: "microsoft-store.md",
    skill: "checking-microsoft-store",
    store: "microsoft",
    flag: "microsoft",
    title: "Microsoft Store",
    description: "Checks a Windows app against Microsoft Store policies before submission. Use when the user is about to submit, publish, or upload to the Microsoft Store or Partner Center, or asks for a Windows app or MSIX compliance check.",
    refuse: "Do not submit the product for certification in Partner Center while the verdict is BLOCKED.",
    look: "Read Package.appxmanifest, its declared capabilities and logo assets, and the Partner Center listing, age ratings, and notes for certification.",
  },
  {
    file: "app-store.md",
    skill: "checking-app-store",
    store: "apple",
    flag: "apple",
    title: "App Store",
    description: "Checks an iOS app against App Store review rules before upload. Use when the user is about to submit, ship, or upload to the App Store, App Store Connect, or TestFlight, or asks for an iOS compliance check.",
    refuse: "Do not run xcrun altool, xcrun notarytool, fastlane deliver, or eas submit while the verdict is BLOCKED.",
    look: "Read Info.plist, PrivacyInfo.xcprivacy, the release configuration, and the App Store Connect review notes.",
  },
  {
    file: "google-play.md",
    skill: "checking-google-play",
    store: "google",
    flag: "google",
    title: "Google Play",
    description: "Checks an Android app against Google Play policy before upload. Use when the user is about to submit, ship, or upload to Google Play or the Play Console, or asks for an Android compliance check.",
    refuse: "Do not publish a Gradle artifact, upload to the Play Console, or run eas submit while the verdict is BLOCKED.",
    look: "Read the release manifest, the Gradle build files, native libraries, and the Play Console Data safety form.",
  },
  {
    file: "samsung-galaxy-store.md",
    skill: "checking-samsung-galaxy-store",
    store: "samsung",
    flag: "samsung",
    title: "Samsung Galaxy Store",
    description: "Checks an Android app against Samsung Galaxy Store rules before upload. Use when the user is about to submit, publish, or upload to the Samsung Galaxy Store or Seller Portal, or asks for a Galaxy Store compliance check.",
    refuse: "Do not submit the app in Seller Portal or run a Galaxy Store publish action while the verdict is BLOCKED.",
    look: "Read the release manifest, the Gradle build files, native libraries, and the Seller Portal Data Safety and Review tabs.",
  },

  {
    file: "macos-notarization.md",
    skill: "checking-macos-notarization",
    store: "macos",
    flag: "macos",
    title: "macOS notarization",
    description: "Checks a macOS app for Developer ID signing, Hardened Runtime, and notarization before direct distribution outside the Mac App Store. Use when the user is about to notarize, staple, or ship a Mac app, disk image, or installer package, or asks for a Gatekeeper or notarization compliance check.",
    refuse: "Do not run notarytool submit, stapler staple, or publish the download while the verdict is BLOCKED.",
    look: "Read the entitlements files, Info.plist, the Xcode project signing settings, and the release script or CI config that signs and notarizes.",
  },

  {
    file: "amazon-appstore.md",
    skill: "checking-amazon-appstore",
    store: "amazon",
    flag: "amazon",
    title: "Amazon Appstore",
    description: "Checks an Android app against Amazon Appstore rules before upload. Use when the user is about to submit, publish, or upload to the Amazon Appstore or the Amazon Developer Console, or asks for an Amazon Appstore or Fire OS compliance check.",
    refuse: "Do not submit the app in the Amazon Developer Console while the verdict is BLOCKED.",
    look: "Read the release manifest, the Gradle build files, native libraries, and the Developer Console privacy, content rating, and supported-device sections.",
  },

  {
    file: "vscode-marketplace.md",
    skill: "checking-vscode-marketplace",
    store: "vscode",
    flag: "vscode",
    title: "VS Code Marketplace",
    description: "Checks a VS Code extension against VS Code Marketplace publishing rules before upload. Use when the user is about to publish, package, or upload an extension to the VS Code Marketplace, or asks for a VS Code extension compliance check.",
    refuse: "Do not run vsce publish or upload a VSIX to the Marketplace while the verdict is BLOCKED.",
    look: "Read package.json (publisher, engines.vscode, categories, icon, repository), README.md, LICENSE, and .vscodeignore.",
  },
  {
    file: "shopify-app-store.md",
    skill: "checking-shopify-app-store",
    store: "shopify",
    flag: "shopify",
    title: "Shopify App Store",
    description: "Checks a Shopify app against Shopify App Store requirements before submission. Use when the user is about to submit, publish, or list an app on the Shopify App Store, or asks for a Shopify compliance check.",
    refuse: "Do not submit the app for Shopify App Store review while the verdict is BLOCKED.",
    look: "Read shopify.app.toml, the webhook handlers, the billing setup, and the App Store listing draft.",
  },
  {
    file: "safari-web-extensions.md",
    skill: "checking-safari-web-extensions",
    store: "safari",
    flag: "safari",
    title: "Safari web extensions",
    description: "Checks a Safari web extension and its containing app before App Store submission or Developer ID distribution. Use when the user is about to submit, publish, or upload a Safari extension, convert a Chrome or Firefox extension for Safari, or asks for a Safari extension compliance check.",
    refuse: "Do not upload the containing app to App Store Connect or submit it for review while the verdict is BLOCKED.",
    look: "Read manifest.json and the resources it names, the containing app and its extension handler, and the App Store Connect privacy answers and review notes. The containing app is also an App Store app, so its listing, privacy labels, and review notes must agree with this extension.",
  },
];

const UMBRELLA_DESCRIPTION = "Checks an iOS app, an Android app, a Windows app, a macOS app, a Chrome extension, a Firefox add-on, a Shopify app, a VS Code extension, or a Safari web extension before store upload or direct distribution. Use when the user is about to submit, ship, publish, or upload to the App Store, Google Play, the Chrome Web Store, Firefox Add-ons, the Samsung Galaxy Store, the Amazon Appstore, the Microsoft Store, the Shopify App Store, or the VS Code Marketplace, ship a Safari web extension, notarize a Mac app, or asks for a compliance check or pre-submit scan.";

function command(layout) {
  return layout === "pack" ? "node scripts/pre-submit.mjs" : "node bin/pre-submit.mjs";
}

function where(layout) {
  return layout === "pack" ? "the directory that contains this SKILL.md" : "the repository root";
}

export function renderLoop(platform, layout = "repo") {
  const bin = command(layout);
  const storeFlag = platform ? ` --store ${platform.flag}` : "";
  return `Copy this list and keep it until the scan exits 0:

\`\`\`
Submission:
- [ ] Run the scan
- [ ] Fix every failure the scanner will not let you attest
- [ ] Attest the agent items
- [ ] Ask the user the human items
- [ ] Scan again
- [ ] Show the warnings, then upload only if the user still wants to
\`\`\`

Run this from ${where(layout)}. Node 20 or newer is required.

\`\`\`bash
${bin} <project>${storeFlag} --json
\`\`\`

\`<project>\` is the folder that holds the Xcode project, the Android app, the extension, the Shopify app, or the VS Code extension package.json.

- Exit 0 and \`"verdict": "CLEAR"\` means this checklist is done. The store can still reject the submission. Show the warnings, then upload only if the user still wants to.
- Exit 1 and \`"verdict": "BLOCKED"\` means do not upload.
- Exit 2 means the command was misused, or that folder has no matching project. Pass the project path again.

Skip items whose \`status\` is \`pass\`, \`na\`, or \`skip\`.

1. \`status\` is \`fail\` and \`overridable\` is false. Edit the project. \`detail\` names the file.
2. \`status\` is \`fail\` and \`overridable\` is true. Edit the project, or attest \`pass\` with evidence a reviewer could check.
3. \`status\` is \`open\` and \`kind\` is \`agent\`. Do the steps in \`do\`, then attest. Use \`na\` only when \`allow_na\` is true.
4. \`status\` is \`open\` and \`kind\` is \`human\`. Ask the user. Record the answer with \`--by human\`.

\`\`\`bash
${bin} <project> --attest <id> --result pass --by agent --evidence "..."
${bin} <project> --attest <id> --result na --by agent --evidence "..."
${bin} <project> --attest <id> --result pass --by human --evidence "..."
\`\`\`

When the attest command rejects the evidence, follow the error and run it again.

Do not write passwords, tokens, or private keys in the evidence. Name where they live, such as the review notes in the store console.

Attestations are written to \`<project>/.pre-submit/attestations.json\`. Keep that directory out of the app's git history.

Scan again after the edits. Upload only when the command exits 0.`;
}

function renderCheckLines(store, includeShip) {
  const sections = groupedChecks(store, { includeShip });
  return sections.map((group) => {
    const lines = group.checks.map((check) => {
      const extra = check.overridable ? ", overridable" : "";
      return `- \`${check.id}\` ${check.severity}, ${check.kind}${extra}. ${check.title}`;
    });
    return `## ${group.name}\n\n${lines.join("\n")}`;
  }).join("\n\n");
}

export function renderPlatformPage(platform) {
  return `# ${platform.title}

${platform.refuse}

${platform.look}

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

${renderCheckLines(platform.store, true)}
`;
}

export function renderUmbrellaSkill(layout = "repo") {
  const links = platforms.map((platform) => `- ${platform.title}: [${platform.file}](${platform.file}), \`--store ${platform.flag}\``).join("\n");
  return `---
name: pre-submit
description: ${JSON.stringify(UMBRELLA_DESCRIPTION)}
---

# Pre-submit

Check the project before any store upload. Ask the user only when an item's \`kind\` is \`human\`.

Read the one platform file that matches the store, then run the loop below.

${links}

Finish one platform before you start the next. Omit \`--store\` when the folder contains more than one kind of project and you want every detected store.

A manifest with \`browser_specific_settings.gecko\` is detected as Firefox, and one with \`browser_specific_settings.safari\` (or a \`SafariWebExtensionHandler\`) as Safari. Pass \`--store chrome\` when that package is the one you will upload to the Chrome Web Store. A \`shopify.app.toml\` is detected as a Shopify app.\n\nAn Android project is detected as Google Play. Galaxy Store is detected only from Samsung IAP or Galaxy Store tooling markers, and the Amazon Appstore only from Amazon Appstore SDK markers, so pass \`--store samsung\` or \`--store amazon\` for those uploads. A \`Package.appxmanifest\` is detected as Microsoft Store; pass \`--store microsoft\` for an EXE/MSI submission with no package manifest. A package.json with \`engines.vscode\` is detected as a VS Code extension. A Safari extension ships inside a containing app, so run the App Store skill on that app too: the safari checks cover the extension, not the whole listing.

${renderLoop(null, layout)}
`;
}

export function renderStandaloneSkill(platform, layout = "repo") {
  return `---
name: ${platform.skill}
description: ${JSON.stringify(platform.description)}
---

# ${platform.title}

This skill checks only ${platform.title}. Ask the user only when an item's \`kind\` is \`human\`.

${platform.refuse}

${platform.look}

${renderLoop(platform, layout)}

The scanner JSON has the steps for each id. Handle each item with the status rules above. Scan and Audience apply to this store too.

${renderCheckLines(platform.store, true)}
`;
}

export function repoSkillFiles() {
  const files = new Map();
  files.set("skills/pre-submit/SKILL.md", renderUmbrellaSkill("repo"));
  for (const platform of platforms) {
    files.set(`skills/pre-submit/${platform.file}`, renderPlatformPage(platform));
    files.set(`skills/${platform.skill}/SKILL.md`, renderStandaloneSkill(platform, "repo"));
  }
  return files;
}

export function packedSkillFiles(name) {
  const files = new Map();
  if (name === "pre-submit") {
    files.set("SKILL.md", renderUmbrellaSkill("pack"));
    for (const platform of platforms) {
      files.set(platform.file, renderPlatformPage(platform));
    }
    return files;
  }
  const platform = platforms.find((item) => item.skill === name);
  if (!platform) throw new Error(`Unknown skill ${name}`);
  files.set("SKILL.md", renderStandaloneSkill(platform, "pack"));
  return files;
}

export const skillNames = ["pre-submit", ...platforms.map((platform) => platform.skill)];
