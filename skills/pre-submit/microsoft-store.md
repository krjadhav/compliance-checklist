# Microsoft Store

Do not submit the product for certification in Partner Center while the verdict is BLOCKED.

Read Package.appxmanifest, its declared capabilities and logo assets, and the Partner Center listing, age ratings, and notes for certification.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Package

- `ms.package.identity` blocker, auto, overridable. The package manifest declares a complete identity
- `ms.package.version` blocker, auto, overridable. The package version follows Store numbering
- `ms.package.assets` warning, auto, overridable. Manifest logo assets exist in the package
- `ms.package.installer` blocker, agent. The submission package route is valid
- `ms.security.dynamic-code` blocker, agent. No dynamic code, malware, or bundled secondary software

## Capabilities

- `ms.capabilities.restricted` blocker, auto, overridable. Restricted capabilities are explained for approval

## Privacy

- `ms.privacy.policy` blocker, agent. Personal information has a privacy policy URL
- `ms.privacy.consent` blocker, agent. Sharing personal information is opt-in and secure

## Listing

- `ms.listing.accurate` blocker, agent. The listing accurately represents the product
- `ms.age.rating` blocker, human. The age ratings questionnaire is answered accurately
- `ms.commerce.rules` blocker, agent. Purchases use an allowed commerce route
- `ms.content.generative-ai` blocker, agent. Live generative AI is disclosed and reportable

## Review

- `ms.identity.partner-center` blocker, human. The name is reserved and identity matches Partner Center
- `ms.certification.notes` blocker, human. Certification can test the product
- `ms.account.type` warning, human. The account type fits the product

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
