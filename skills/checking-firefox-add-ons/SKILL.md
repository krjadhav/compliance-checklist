---
name: checking-firefox-add-ons
description: "Checks a Firefox add-on against addons.mozilla.org policy before upload. Use when the user is about to submit, sign, or upload to Firefox Add-ons or AMO, or asks for a Firefox or add-on compliance check."
---

# Firefox Add-ons

This skill checks only Firefox Add-ons. Ask the user only when an item's `kind` is `human`.

Do not submit the add-on to addons.mozilla.org or request signing while the verdict is BLOCKED.

Read manifest.json, including browser_specific_settings.gecko, and the notes for reviewers.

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
node bin/pre-submit.mjs <project> --store firefox --json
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

- `amo.manifest.valid` blocker, auto. Ship a Manifest V2 or V3 package
- `amo.manifest.id` blocker, auto, overridable. The add-on ID is set before submission
- `amo.code.remote` blocker, auto. Keep executable code inside the package
- `amo.source.submission` blocker, agent. Bundled or minified code ships its source
- `amo.libraries.third-party` blocker, agent. Third-party libraries are unmodified releases

## Permissions

- `amo.permissions.minimal` blocker, agent. Permissions are only the ones the feature needs

## Privacy

- `amo.data.collection` blocker, auto, overridable. Data collection is declared in the manifest
- `amo.privacy.policy` blocker, agent. Transmitted data has a privacy policy

## Listing

- `amo.listing.honest` blocker, agent. The listing has no surprises
- `amo.review.notes` blocker, human. Reviewer notes and test credentials are ready
- `amo.signing.channel` blocker, human. The distribution channel is signed through AMO

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
