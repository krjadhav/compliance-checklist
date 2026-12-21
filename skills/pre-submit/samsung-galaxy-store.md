# Samsung Galaxy Store

Do not submit the app in Seller Portal or run a Galaxy Store publish action while the verdict is BLOCKED.

Read the release manifest, the Gradle build files, native libraries, and the Seller Portal Data Safety and Review tabs.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Release

- `samsung.target.api` blocker, auto, overridable. The upload targets API 26 or higher
- `samsung.release.debuggable` blocker, auto. The submitted binary is not a debuggable trial build
- `samsung.native.16kb` warning, agent. Native code supports 16 KB page sizes
- `samsung.account.commercial` blocker, human. The Seller Portal account has commercial seller status

## Permissions

- `samsung.install.packages` blocker, auto, overridable. The app does not download or install other apps
- `samsung.iap.billing-permission` blocker, auto, overridable. Samsung IAP code declares its billing permission

## Privacy

- `samsung.privacy.policy` blocker, agent. User data has an in-app privacy policy and a Seller Portal URL
- `samsung.data.safety` blocker, human. The Data Safety tab matches this build

## Listing

- `samsung.iap.samsung` warning, agent. In-app products are registered for Samsung IAP
- `samsung.listing.accurate` blocker, agent. The listing accurately shows this build
- `samsung.age.rating` blocker, human. Age rating and category fit the app
- `samsung.review.test-account` blocker, human. Review comments and a test account are ready

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
