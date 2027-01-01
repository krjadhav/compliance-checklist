---
name: checking-microsoft-store
description: "Checks a Windows app against Microsoft Store policies before submission. Use when the user is about to submit, publish, or upload to the Microsoft Store or Partner Center, or asks for a Windows app or MSIX compliance check."
---

# Microsoft Store

This skill checks only Microsoft Store. Ask the user only when an item's `kind` is `human`.

Do not submit the product for certification in Partner Center while the verdict is BLOCKED.

Read Package.appxmanifest, its declared capabilities and logo assets, and the Partner Center listing, age ratings, and notes for certification.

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
node bin/pre-submit.mjs <project> --store microsoft --json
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

- `ms.package.identity` blocker, auto, overridable. The package manifest declares a complete identity
- `ms.package.version` blocker, auto, overridable. The package version follows Store numbering
- `ms.package.assets` warning, auto, overridable. Manifest logo assets exist in the package
- `ms.package.installer` blocker, agent. The submission package route is valid
- `ms.security.dynamic-code` blocker, agent. No dynamic code, malware, or bundled secondary software

## Capabilities

- `ms.capabilities.restricted` blocker, auto, overridable. Restricted capabilities are explained for approval

## Privacy

- `ms.privacy.policy` blocker, agent. Personal information has a privacy policy URL
- `ms.privacy.consent` blocker, agent. Sharing personal information is opt-in and secure

## Listing

- `ms.listing.accurate` blocker, agent. The listing accurately represents the product
- `ms.age.rating` blocker, human. The age ratings questionnaire is answered accurately
- `ms.commerce.rules` blocker, agent. Purchases use an allowed commerce route
- `ms.content.generative-ai` blocker, agent. Live generative AI is disclosed and reportable

## Review

- `ms.identity.partner-center` blocker, human. The name is reserved and identity matches Partner Center
- `ms.certification.notes` blocker, human. Certification can test the product
- `ms.account.type` warning, human. The account type fits the product

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
