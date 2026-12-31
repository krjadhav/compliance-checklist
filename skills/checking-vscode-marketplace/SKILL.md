---
name: checking-vscode-marketplace
description: "Checks a VS Code extension against VS Code Marketplace publishing rules before upload. Use when the user is about to publish, package, or upload an extension to the VS Code Marketplace, or asks for a VS Code extension compliance check."
---

# VS Code Marketplace

This skill checks only VS Code Marketplace. Ask the user only when an item's `kind` is `human`.

Do not run vsce publish or upload a VSIX to the Marketplace while the verdict is BLOCKED.

Read package.json (publisher, engines.vscode, categories, icon, repository), README.md, LICENSE, and .vscodeignore.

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
node bin/pre-submit.mjs <project> --store vscode --json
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

- `vscode.manifest.required` blocker, auto. Required manifest fields are publishable
- `vscode.manifest.entry` blocker, auto, overridable. The entry point and contributions are in the package
- `vscode.api.proposed` blocker, auto. No proposed API is enabled
- `vscode.package.vscodeignore` warning, auto. Development files stay out of the VSIX

## Listing

- `vscode.listing.metadata` blocker, auto, overridable. Display name, description, categories, and keywords are valid
- `vscode.listing.icon` warning, auto. The Marketplace icon is a packaged PNG
- `vscode.listing.readme` blocker, auto, overridable. README images resolve over https and are not user SVGs
- `vscode.listing.repository` warning, auto. Repository and license links are declared
- `vscode.listing.honest` blocker, agent. The listing matches the shipped behavior

## Privacy

- `vscode.trust.capabilities` warning, auto. Untrusted-workspace support is declared on purpose
- `vscode.privacy.telemetry` blocker, agent. Telemetry and external calls are disclosed

## Publishing

- `vscode.publisher.ready` blocker, human. The publisher identity can publish this extension

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
