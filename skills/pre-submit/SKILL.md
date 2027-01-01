---
name: pre-submit
description: "Checks an iOS app, an Android app, a Windows app, a macOS app, a Chrome extension, a Firefox add-on, a Shopify app, a VS Code extension, or a Safari web extension before store upload or direct distribution. Use when the user is about to submit, ship, publish, or upload to the App Store, Google Play, the Chrome Web Store, Firefox Add-ons, the Samsung Galaxy Store, the Amazon Appstore, the Microsoft Store, the Shopify App Store, or the VS Code Marketplace, ship a Safari web extension, notarize a Mac app, or asks for a compliance check or pre-submit scan."
---

# Pre-submit

Check the project before any store upload. Ask the user only when an item's `kind` is `human`.

Read the one platform file that matches the store, then run the loop below.

- Chrome Web Store: [chrome-web-store.md](chrome-web-store.md), `--store chrome`
- Firefox Add-ons: [firefox-add-ons.md](firefox-add-ons.md), `--store firefox`
- Microsoft Store: [microsoft-store.md](microsoft-store.md), `--store microsoft`
- App Store: [app-store.md](app-store.md), `--store apple`
- Google Play: [google-play.md](google-play.md), `--store google`
- Samsung Galaxy Store: [samsung-galaxy-store.md](samsung-galaxy-store.md), `--store samsung`
- macOS notarization: [macos-notarization.md](macos-notarization.md), `--store macos`
- Amazon Appstore: [amazon-appstore.md](amazon-appstore.md), `--store amazon`
- VS Code Marketplace: [vscode-marketplace.md](vscode-marketplace.md), `--store vscode`
- Shopify App Store: [shopify-app-store.md](shopify-app-store.md), `--store shopify`
- Safari web extensions: [safari-web-extensions.md](safari-web-extensions.md), `--store safari`

Finish one platform before you start the next. Omit `--store` when the folder contains more than one kind of project and you want every detected store.

A manifest with `browser_specific_settings.gecko` is detected as Firefox, and one with `browser_specific_settings.safari` (or a `SafariWebExtensionHandler`) as Safari. Pass `--store chrome` when that package is the one you will upload to the Chrome Web Store. A `shopify.app.toml` is detected as a Shopify app.

An Android project is detected as Google Play. Galaxy Store is detected only from Samsung IAP or Galaxy Store tooling markers, and the Amazon Appstore only from Amazon Appstore SDK markers, so pass `--store samsung` or `--store amazon` for those uploads. A `Package.appxmanifest` is detected as Microsoft Store; pass `--store microsoft` for an EXE/MSI submission with no package manifest. A package.json with `engines.vscode` is detected as a VS Code extension. A Safari extension ships inside a containing app, so run the App Store skill on that app too: the safari checks cover the extension, not the whole listing.

Copy this list and keep it until the scan exits 0:

```
Submission:
- [ ] Run the scan
- [ ] Fix every failure the scanner will not let you attest
- [ ] Attest the agent items
- [ ] Ask the user the human items
- [ ] Scan again
- [ ] Show the warnings, then upload only if the user still wants to
```

Run this from the repository root. Node 20 or newer is required.

```bash
node bin/pre-submit.mjs <project> --json
```

`<project>` is the folder that holds the Xcode project, the Android app, the extension, the Shopify app, or the VS Code extension package.json.

- Exit 0 and `"verdict": "CLEAR"` means this checklist is done. The store can still reject the submission. Show the warnings, then upload only if the user still wants to.
- Exit 1 and `"verdict": "BLOCKED"` means do not upload.
- Exit 2 means the command was misused, or that folder has no matching project. Pass the project path again.

Skip items whose `status` is `pass`, `na`, or `skip`.

1. `status` is `fail` and `overridable` is false. Edit the project. `detail` names the file.
2. `status` is `fail` and `overridable` is true. Edit the project, or attest `pass` with evidence a reviewer could check.
3. `status` is `open` and `kind` is `agent`. Do the steps in `do`, then attest. Use `na` only when `allow_na` is true.
4. `status` is `open` and `kind` is `human`. Ask the user. Record the answer with `--by human`.

```bash
node bin/pre-submit.mjs <project> --attest <id> --result pass --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result na --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result pass --by human --evidence "..."
```

When the attest command rejects the evidence, follow the error and run it again.

Do not write passwords, tokens, or private keys in the evidence. Name where they live, such as the review notes in the store console.

Attestations are written to `<project>/.pre-submit/attestations.json`. Keep that directory out of the app's git history.

Scan again after the edits. Upload only when the command exits 0.
