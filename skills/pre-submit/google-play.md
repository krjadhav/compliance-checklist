# Google Play

Do not publish a Gradle artifact, upload to the Play Console, or run eas submit while the verdict is BLOCKED.

Read the release manifest, the Gradle build files, native libraries, and the Play Console Data safety form.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Release

- `play.target.api` blocker, auto, overridable. The upload targets the required API level
- `play.release.debuggable` blocker, auto. The release build is not debuggable
- `play.abi.64bit` blocker, auto, overridable. Native code includes a 64-bit library
- `play.billing.library` blocker, auto. Play Billing Library is a version Play still accepts
- `play.backup.sensitive` warning, auto. Backup rules exclude secrets

## Permissions

- `play.permissions.restricted` blocker, auto, overridable. Restricted permissions have an allowed core use
- `play.permissions.contacts-picker` blocker, auto, overridable. Contacts access uses the Contact Picker unless broad access is core
- `play.permissions.location-scope` blocker, auto, overridable. Precise location is the minimum scope, declared where kept
- `play.permissions.call-log-verification` blocker, auto, overridable. READ_CALL_LOG is not used for phone-call account verification
- `play.data.safety` blocker, human. The Data safety form matches runtime behavior
- `play.privacy.policy` blocker, agent. The privacy policy URL loads and matches the app
- `play.ads.id` blocker, agent. Advertising ID use is declared
- `play.families` blocker, agent. Child-directed apps meet the families rules
- `play.data.types-purposes` blocker, agent. Every Data safety data type has a purpose and a user choice
- `play.data.collection-vs-sharing` blocker, agent. Collected and shared are answered as Play defines them
- `play.data.encryption-transit` warning, auto, overridable. Collected data is encrypted in transit
- `play.data.permission-signals` warning, auto, overridable. Sensitive permissions are mapped to Data safety types
- `play.data.deletion-request` blocker, human. The deletion-request answer matches a working path
- `play.data.sdk-third-party` blocker, agent. SDK data collection is declared as the app's own
- `play.data.families-interplay` blocker, agent. Children's data practices meet the families limits

## Listing

- `play.billing.digital` blocker, agent. Digital goods use Play Billing
- `play.account.deletion` blocker, agent. Account creation includes deletion and a web deletion URL
- `play.content.rating` blocker, human. A content rating is complete
- `play.listing.accurate` blocker, agent. The store listing matches the app
- `play.testing.closed` blocker, human. A new personal account has finished closed testing
- `play.account.ready` blocker, human. The Play account can ship this app

## Quality

- `play.quality.memory-usage` blocker, agent. Memory usage stays under the Play p90 thresholds
- `play.quality.bitmap-memory` blocker, agent. Bitmap memory is released outside the foreground
- `play.quality.dex-optimisation` blocker, auto, overridable. Large DEX code meets the 25% optimisation coverage floor

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
