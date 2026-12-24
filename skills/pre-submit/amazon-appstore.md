# Amazon Appstore

Do not submit the app in the Amazon Developer Console while the verdict is BLOCKED.

Read the release manifest, the Gradle build files, native libraries, and the Developer Console privacy, content rating, and supported-device sections.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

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
