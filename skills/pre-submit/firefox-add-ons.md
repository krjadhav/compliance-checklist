# Firefox Add-ons

Do not submit the add-on to addons.mozilla.org or request signing while the verdict is BLOCKED.

Read manifest.json, including browser_specific_settings.gecko, and the notes for reviewers.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Package

- `amo.manifest.valid` blocker, auto. Ship a Manifest V2 or V3 package
- `amo.manifest.id` blocker, auto, overridable. The add-on ID is set before submission
- `amo.code.remote` blocker, auto. Keep executable code inside the package
- `amo.source.submission` blocker, agent. Bundled or minified code ships its source
- `amo.libraries.third-party` blocker, agent. Third-party libraries are unmodified releases

## Permissions

- `amo.permissions.minimal` blocker, agent. Permissions are only the ones the feature needs

## Privacy

- `amo.data.collection` blocker, auto, overridable. Data collection is declared in the manifest
- `amo.privacy.policy` blocker, agent. Transmitted data has a privacy policy

## Listing

- `amo.listing.honest` blocker, agent. The listing has no surprises
- `amo.review.notes` blocker, human. Reviewer notes and test credentials are ready
- `amo.signing.channel` blocker, human. The distribution channel is signed through AMO

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
