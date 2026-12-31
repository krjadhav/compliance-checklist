---
name: checking-amazon-appstore
description: "Checks an Android app against Amazon Appstore rules before upload. Use when the user is about to submit, publish, or upload to the Amazon Appstore or the Amazon Developer Console, or asks for an Amazon Appstore or Fire OS compliance check."
---

# Amazon Appstore

This skill checks only Amazon Appstore. Ask the user only when an item's `kind` is `human`.

Do not submit the app in the Amazon Developer Console while the verdict is BLOCKED.

Read the release manifest, the Gradle build files, native libraries, and the Developer Console privacy, content rating, and supported-device sections.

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
node bin/pre-submit.mjs <project> --store amazon --json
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

## Release

- `amazon.target.api` blocker, auto, overridable. targetSdk meets the Fire OS versions you target
- `amazon.version.declared` blocker, auto, overridable. versionName and versionCode are declared for the Appstore
- `amazon.native.64bit` warning, auto, overridable. Native libraries have matching 64-bit builds
- `amazon.manifest.legacy` warning, auto. The manifest has no legacy uses-amzn-sdk tag
- `amazon.testing.physical` blocker, human. The app was tested on a physical Fire device
- `amazon.account.ready` blocker, human. The developer account, signing, and DRM choices are ready

## Compatibility

- `amazon.gms.dependence` blocker, auto, overridable. The Fire OS build does not depend on Google Play services
- `amazon.device.targeting` blocker, agent. Supported devices match the manifest filters

## Privacy

- `amazon.privacy.labels` blocker, human. The privacy questionnaire is complete and matches this build

## Listing

- `amazon.iap.digital` blocker, agent. Digital goods use Amazon In-App Purchasing
- `amazon.content.rating` blocker, human. The content rating questionnaire is complete and honest
- `amazon.listing.assets` blocker, agent. Listing images and descriptions match the app

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
