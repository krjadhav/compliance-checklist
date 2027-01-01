# Safari web extensions

Do not upload the containing app to App Store Connect or submit it for review while the verdict is BLOCKED.

Read manifest.json and the resources it names, the containing app and its extension handler, and the App Store Connect privacy answers and review notes. The containing app is also an App Store app, so its listing, privacy labels, and review notes must agree with this extension.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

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
