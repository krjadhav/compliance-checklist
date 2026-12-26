---
name: checking-wordpress-plugins
description: "Checks a WordPress plugin against WordPress.org Plugin Directory guidelines before submission. Use when the user is about to submit, publish, or release a plugin to WordPress.org, or asks for a WordPress plugin compliance check."
---

# WordPress.org Plugins

This skill checks only WordPress.org Plugins. Ask the user only when an item's `kind` is `human`.

Do not submit the plugin zip to WordPress.org or commit a release to its SVN repository while the verdict is BLOCKED.

Read the main plugin file header, readme.txt, and any code that contacts external servers.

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
node bin/pre-submit.mjs <project> --store wordpress --json
```

`<project>` is the folder that holds the Xcode project, the Android app, the extension, or the WordPress plugin main file.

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
