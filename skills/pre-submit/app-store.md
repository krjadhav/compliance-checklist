# App Store

Do not run xcrun altool, xcrun notarytool, fastlane deliver, or eas submit while the verdict is BLOCKED.

Read Info.plist, PrivacyInfo.xcprivacy, the release configuration, and the App Store Connect review notes.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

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
