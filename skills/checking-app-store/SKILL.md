---
name: checking-app-store
description: "Checks an iOS app against App Store review rules before upload. Use when the user is about to submit, ship, or upload to the App Store, App Store Connect, or TestFlight, or asks for an iOS compliance check."
---

# App Store

This skill checks only App Store. Ask the user only when an item's `kind` is `human`.

Do not run xcrun altool, xcrun notarytool, fastlane deliver, or eas submit while the verdict is BLOCKED.

Read Info.plist, PrivacyInfo.xcprivacy, the release configuration, and the App Store Connect review notes.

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
node bin/pre-submit.mjs <project> --store apple --json
```

`<project>` is the folder that holds the Xcode project, the Android app, or the extension.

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

## Privacy

- `apple.privacy.usage` blocker, auto. Sensitive APIs have a specific purpose string
- `apple.privacy.manifest` blocker, auto, overridable. Required-reason APIs are declared in a privacy manifest
- `apple.privacy.encryption` blocker, auto, overridable. Export compliance is answered on the build
- `apple.privacy.policy` blocker, agent. The privacy policy matches the binary
- `apple.privacy.labels` blocker, human. App Privacy details match the release
- `apple.tracking.att` blocker, agent. Tracking waits for the tracking permission
- `apple.privacy.ai-sharing` blocker, agent. Sharing data with third-party AI needs explicit permission
- `apple.privacy.collect-definition` blocker, agent. The label inventory uses Apple's collect definition
- `apple.privacy.data-types-purposes` blocker, agent. Each data type has its purposes and linkage answered
- `apple.privacy.third-party-sdks` blocker, agent. Third-party SDK data is on the label, even if you do not use it
- `apple.privacy.tracking-label` blocker, agent. Data Used to Track You matches the tracking definition
- `apple.privacy.manifest-consistency` blocker, auto, overridable. PrivacyInfo.xcprivacy tracking and data entries are consistent
- `apple.privacy.report-reconciliation` blocker, agent. The label is reconciled with the Xcode privacy report
- `apple.privacy.webview-ip` warning, agent. Web-view, IP, and free-form data are declared by type
- `apple.privacy.deletion-label` blocker, agent. Deletion, privacy choices, and the label describe the same data

## Review

- `apple.binary.uiwebview` blocker, auto. The binary does not link UIWebView
- `apple.review.localhost` warning, auto. Release code does not point at localhost
- `apple.metadata.placeholder` warning, auto. User-facing copy is finished
- `apple.review.demo` blocker, human. Review has a working demo account
- `apple.review.backend` blocker, agent. The backend review will hit is live
- `apple.review.notes` blocker, human. Review notes explain the app
- `apple.binary.visible` blocker, agent. The build contains no hidden behavior
- `apple.metadata.accurate` blocker, agent. Screenshots and description match this build
- `apple.design.native` blocker, agent. The app does more than wrap a website
- `apple.build.sdk` blocker, agent. The build uses the current Xcode and SDKs

## Accounts

- `apple.account.deletion` blocker, agent. Account creation includes in-app deletion
- `apple.payments.digital` blocker, agent. Digital goods use in-app purchase
- `apple.login.choice` blocker, agent. Third-party login has an equivalent choice
- `apple.account.active` blocker, human. The developer account can submit

## Content

- `apple.ugc.safety` blocker, agent. People can report user-generated content
- `apple.age.questionnaire` blocker, human. The age rating questionnaire is saved

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
