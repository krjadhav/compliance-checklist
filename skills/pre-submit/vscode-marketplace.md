# VS Code Marketplace

Do not run vsce publish or upload a VSIX to the Marketplace while the verdict is BLOCKED.

Read package.json (publisher, engines.vscode, categories, icon, repository), README.md, LICENSE, and .vscodeignore.

The scanner JSON has the steps for each id. Handle each item with the status rules in this skill. Scan and Audience apply to this store too.

## Package

- `vscode.manifest.required` blocker, auto. Required manifest fields are publishable
- `vscode.manifest.entry` blocker, auto, overridable. The entry point and contributions are in the package
- `vscode.api.proposed` blocker, auto. No proposed API is enabled
- `vscode.package.vscodeignore` warning, auto. Development files stay out of the VSIX

## Listing

- `vscode.listing.metadata` blocker, auto, overridable. Display name, description, categories, and keywords are valid
- `vscode.listing.icon` warning, auto. The Marketplace icon is a packaged PNG
- `vscode.listing.readme` blocker, auto, overridable. README images resolve over https and are not user SVGs
- `vscode.listing.repository` warning, auto. Repository and license links are declared
- `vscode.listing.honest` blocker, agent. The listing matches the shipped behavior

## Privacy

- `vscode.trust.capabilities` warning, auto. Untrusted-workspace support is declared on purpose
- `vscode.privacy.telemetry` blocker, agent. Telemetry and external calls are disclosed

## Publishing

- `vscode.publisher.ready` blocker, human. The publisher identity can publish this extension

## Scan

- `ship.scan.complete` blocker, auto. The scan read the project
- `ship.secrets.clear` blocker, auto. The package has no live secrets

## Audience

- `ship.ai.safeguards` blocker, agent. Generative features have safeguards
- `ship.children.duties` blocker, agent. Children's data has a deliberate path
- `ship.eu.consumer` warning, human. EU distribution duties are answered
