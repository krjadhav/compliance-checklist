---
name: checking-shopify-app-store
description: "Checks a Shopify app against Shopify App Store requirements before submission. Use when the user is about to submit, publish, or list an app on the Shopify App Store, or asks for a Shopify compliance check."
---

# Shopify App Store

This skill checks only Shopify App Store. Ask the user only when an item's `kind` is `human`.

Do not submit the app for Shopify App Store review while the verdict is BLOCKED.

Read shopify.app.toml, the webhook handlers, the billing setup, and the App Store listing draft.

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
node bin/pre-submit.mjs <project> --store shopify --json
```

`<project>` is the folder that holds the Xcode project, the Android app, the extension, the Shopify app, or the VS Code extension package.json.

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

## Config

- `shopify.config.app-url` blocker, auto, overridable. App config names a production HTTPS application URL
- `shopify.scopes.sensitive` blocker, auto, overridable. Sensitive scopes have a demonstrated need
- `shopify.api.graphql-only` blocker, auto, overridable. New public apps use only the GraphQL Admin API
- `shopify.scopes.minimum` blocker, agent. Only the access scopes the app needs are requested
- `shopify.install.oauth` blocker, agent. Install starts on Shopify and authenticates immediately
- `shopify.embedded.session` blocker, agent. The embedded app works without third-party cookies

## Security

- `shopify.security.expiring-tokens` blocker, agent. Offline Admin API access uses expiring tokens
- `shopify.security.ip-allowlist` blocker, agent. Admin API access is restricted to your servers by IP allowlist
- `shopify.security.network-access` blocker, agent. Storefront network access is declared in app config

## Privacy

- `shopify.webhooks.compliance` blocker, auto, overridable. All three mandatory compliance webhooks are subscribed
- `shopify.webhooks.uri` blocker, auto. Webhook endpoints use HTTPS or a relative path
- `shopify.privacy.policy` blocker, agent. A privacy policy is linked from the listing
- `shopify.privacy.protected-data` blocker, agent. Protected customer data access is requested before review

## Listing

- `shopify.billing.shopify` blocker, agent. App charges go through Shopify billing

## Review

- `shopify.review.ready` blocker, human. Listing, screencast, credentials, and contacts are ready

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
