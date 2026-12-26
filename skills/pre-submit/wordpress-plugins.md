# WordPress.org Plugins

Do not submit the plugin zip to WordPress.org or commit a release to its SVN repository while the verdict is BLOCKED.

Read the main plugin file header, readme.txt, and any code that contacts external servers.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Package

- `wp.header.required` blocker, auto. One main file carries a complete plugin header
- `wp.header.compatibility` blocker, auto, overridable. Compatibility headers are numeric and in the main file
- `wp.readme.fields` blocker, auto. readme.txt header fields validate
- `wp.version.match` blocker, auto. Stable tag matches the plugin version
- `wp.license.gpl` blocker, auto, overridable. The declared license is GPL-compatible and consistent

## Code

- `wp.code.remote-assets` blocker, auto, overridable. No remote assets, unfiltered uploads, or bundled core libraries
- `wp.code.direct-access` warning, auto. The main file exits on direct access
- `wp.code.readable` blocker, agent. Code is human-readable with no locked functionality

## Listing

- `wp.readme.sections` warning, auto. The readme describes and changelogs this release
- `wp.listing.trademark` blocker, agent. Name, slug, and tags respect brands and do not spam

## Privacy

- `wp.privacy.external` blocker, agent. External services and tracking need consent and disclosure

## Release

- `wp.release.svn` blocker, human. The directory release path is ready

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
