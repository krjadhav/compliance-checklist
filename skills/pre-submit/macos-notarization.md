# macOS notarization

Do not run notarytool submit, stapler staple, or publish the download while the verdict is BLOCKED.

Read the entitlements files, Info.plist, the Xcode project signing settings, and the release script or CI config that signs and notarizes.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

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
