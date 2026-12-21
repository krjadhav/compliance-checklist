# Chrome Web Store

Do not call the Chrome Web Store publish API or submit the item in the dashboard while the verdict is BLOCKED.

Read manifest.json, the files it names, and the privacy tab in the dashboard.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Package

- `cws.manifest.valid` blocker, auto. Ship a Manifest V3 package
- `cws.manifest.files` blocker, auto. Every file the manifest names is in the package
- `cws.mv3.remote-code` blocker, auto. Keep executable code inside the package
- `cws.mv3.string-exec` warning, auto. Avoid executing strings
- `cws.code.obfuscated` warning, auto. Code is readable after minification

## Permissions

- `cws.permissions.unused` blocker, auto, overridable. Drop permissions the code never calls
- `cws.permissions.broad-host` warning, auto. Host access is as narrow as the feature
- `cws.permissions.justified` blocker, agent. Each permission is required for the current feature
- `cws.permissions.optional-runtime` warning, auto, overridable. Optional permissions are requested at runtime
- `cws.permissions.request-gesture` blocker, agent. Runtime permission requests wait for a user gesture
- `cws.permissions.host-warnings` blocker, agent. Host permissions match the warning users will see
- `cws.permissions.activetab-fit` blocker, agent. activeTab is used only for invocation-time access
- `cws.permissions.net-request` blocker, auto, overridable. Network blocking uses declarativeNetRequest, not webRequestBlocking
- `cws.permissions.sidepanel-offscreen` warning, auto, overridable. Side panel and offscreen permissions are wired to a real surface
- `cws.permissions.warning-update` blocker, human. New permission warnings will not strand existing users

## Listing

- `cws.metadata.listing` blocker, auto. Name, description, and 128px icon are present
- `cws.metadata.repetition` warning, auto. The description is not a keyword list
- `cws.purpose.single` blocker, agent. The extension has one purpose
- `cws.behavior.works` blocker, agent. The packed item works on a clean profile
- `cws.behavior.honest` blocker, agent. Listing, icon, and behavior describe the same product
- `cws.purpose.minimum` blocker, agent. The item itself does the work
- `cws.overrides.api` blocker, agent. New tab and search use the override APIs
- `cws.install.honest` blocker, human. The install path does not hide what is being installed

## Privacy

- `cws.transport.https` warning, auto. User data moves over HTTPS
- `cws.privacy.policy` blocker, agent. A working privacy policy is in the dashboard field
- `cws.privacy.practices` blocker, agent. Dashboard disclosures match collection
- `cws.affiliate.disclosure` blocker, agent. Affiliate codes wait for a related user action

## Content

- `cws.content.prohibited` blocker, agent. The item stays inside content rules
- `cws.account.ready` blocker, human. The developer account and the review notes are ready

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
