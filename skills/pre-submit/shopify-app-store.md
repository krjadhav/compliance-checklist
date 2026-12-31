# Shopify App Store

Do not submit the app for Shopify App Store review while the verdict is BLOCKED.

Read shopify.app.toml, the webhook handlers, the billing setup, and the App Store listing draft.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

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
