---
name: checking-macos-notarization
description: "Checks a macOS app for Developer ID signing, Hardened Runtime, and notarization before direct distribution outside the Mac App Store. Use when the user is about to notarize, staple, or ship a Mac app, disk image, or installer package, or asks for a Gatekeeper or notarization compliance check."
---

# macOS notarization

This skill checks only macOS notarization. Ask the user only when an item's `kind` is `human`.

Do not run notarytool submit, stapler staple, or publish the download while the verdict is BLOCKED.

Read the entitlements files, Info.plist, the Xcode project signing settings, and the release script or CI config that signs and notarizes.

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
node bin/pre-submit.mjs <project> --store macos --json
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

## Signing

- `macos.signing.developer-id` blocker, auto, overridable. Sign with a Developer ID certificate, not a development or ad hoc identity
- `macos.hardened-runtime.enabled` blocker, auto, overridable. Hardened Runtime is enabled for app and command-line targets
- `macos.entitlements.get-task-allow` blocker, auto. No get-task-allow entitlement in the distribution build
- `macos.entitlements.exceptions` warning, auto, overridable. Hardened Runtime exceptions are few and justified
- `macos.signing.nested-code` blocker, agent. Every nested executable is signed inside-out with a secure timestamp

## Notarization

- `macos.bundle.info` blocker, auto, overridable. Bundle identifier, version, and minimum macOS are declared
- `macos.notarization.workflow` warning, auto, overridable. Release script notarizes with notarytool and staples the ticket
- `macos.notarization.accepted` blocker, agent. Notary service accepted this exact artifact and the ticket is stapled

## Distribution

- `macos.privacy.resource-access` warning, agent. Protected-resource entitlements and purpose strings cover plug-ins too
- `macos.gatekeeper.quarantine-test` blocker, human. A quarantined download passes Gatekeeper on a clean Mac
- `macos.updates.renotarize` warning, agent. Auto-updates ship signed, notarized builds and keep the seal intact

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
