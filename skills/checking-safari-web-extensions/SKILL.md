---
name: checking-safari-web-extensions
description: "Checks a Safari web extension and its containing app before App Store submission or Developer ID distribution. Use when the user is about to submit, publish, or upload a Safari extension, convert a Chrome or Firefox extension for Safari, or asks for a Safari extension compliance check."
---

# Safari web extensions

This skill checks only Safari web extensions. Ask the user only when an item's `kind` is `human`.

Do not upload the containing app to App Store Connect or submit it for review while the verdict is BLOCKED.

Read manifest.json and the resources it names, the containing app and its extension handler, and the App Store Connect privacy answers and review notes. The containing app is also an App Store app, so its listing, privacy labels, and review notes must agree with this extension.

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
node bin/pre-submit.mjs <project> --store safari --json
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

The scanner JSON has the steps for each id. Handle each item with the status rules above. Scan and Audience apply to this store too.

## Package

- `safari.manifest.valid` blocker, auto. Ship a manifest Safari can load, with name and version
- `safari.manifest.files` blocker, auto. Every file the manifest names is in the extension
- `safari.code.remote` blocker, auto. Keep executable code inside the extension
- `safari.background.nonpersistent` warning, auto, overridable. Background page is non-persistent, or a service worker
- `safari.native-messaging.handler` warning, auto, overridable. Native messaging has a containing-app handler
- `safari.manifest.metadata` warning, auto, overridable. Description and icon say what the extension does

## Permissions

- `safari.permissions.host` warning, auto, overridable. Host access starts narrow; ask per site at runtime
- `safari.permissions.unused` warning, auto, overridable. Drop permissions the code never calls
- `safari.permissions.rationale` blocker, agent. Every permission and host pattern has a user-facing reason

## Privacy

- `safari.privacy.data` blocker, agent. Browsing data handling matches the privacy policy and labels

## Review

- `safari.containing-app.ready` blocker, agent. Containing app or packager build is signed and explains enabling
- `safari.review.enablement` blocker, human. A reviewer can enable and exercise the extension from your notes

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
