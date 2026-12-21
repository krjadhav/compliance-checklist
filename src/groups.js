import { checks } from "./catalog.js";

const GROUP = {
  "cws.manifest.valid": "Package",
  "cws.manifest.files": "Package",
  "cws.mv3.remote-code": "Package",
  "cws.mv3.string-exec": "Package",
  "cws.code.obfuscated": "Package",
  "cws.permissions.unused": "Permissions",
  "cws.permissions.broad-host": "Permissions",
  "cws.permissions.justified": "Permissions",
  "cws.metadata.listing": "Listing",
  "cws.metadata.repetition": "Listing",
  "cws.behavior.works": "Listing",
  "cws.behavior.honest": "Listing",
  "cws.purpose.single": "Listing",
  "cws.purpose.minimum": "Listing",
  "cws.install.honest": "Listing",
  "cws.overrides.api": "Listing",
  "cws.privacy.policy": "Privacy",
  "cws.privacy.practices": "Privacy",
  "cws.transport.https": "Privacy",
  "cws.affiliate.disclosure": "Privacy",
  "cws.content.prohibited": "Content",
  "cws.account.ready": "Content",
  "apple.privacy.usage": "Privacy",
  "apple.privacy.manifest": "Privacy",
  "apple.privacy.encryption": "Privacy",
  "apple.privacy.policy": "Privacy",
  "apple.privacy.labels": "Privacy",
  "apple.tracking.att": "Privacy",
  "apple.review.localhost": "Review",
  "apple.metadata.placeholder": "Review",
  "apple.review.demo": "Review",
  "apple.review.backend": "Review",
  "apple.review.notes": "Review",
  "apple.metadata.accurate": "Review",
  "apple.binary.visible": "Review",
  "apple.binary.uiwebview": "Review",
  "apple.design.native": "Review",
  "apple.account.deletion": "Accounts",
  "apple.account.active": "Accounts",
  "apple.payments.digital": "Accounts",
  "apple.login.choice": "Accounts",
  "apple.ugc.safety": "Content",
  "apple.age.questionnaire": "Content",
  "apple.build.sdk": "Review",
  "apple.privacy.ai-sharing": "Privacy",
  "amo.manifest.valid": "Package",
  "amo.manifest.id": "Package",
  "amo.code.remote": "Package",
  "amo.source.submission": "Package",
  "amo.libraries.third-party": "Package",
  "amo.permissions.minimal": "Permissions",
  "amo.data.collection": "Privacy",
  "amo.privacy.policy": "Privacy",
  "amo.listing.honest": "Listing",
  "amo.review.notes": "Listing",
  "amo.signing.channel": "Listing",
  "play.target.api": "Release",
  "play.release.debuggable": "Release",
  "play.abi.64bit": "Release",
  "play.billing.library": "Release",
  "play.backup.sensitive": "Release",
  "play.permissions.restricted": "Permissions",
  "play.data.safety": "Permissions",
  "play.privacy.policy": "Permissions",
  "play.ads.id": "Permissions",
  "play.families": "Permissions",
  "play.billing.digital": "Listing",
  "play.account.deletion": "Listing",
  "play.content.rating": "Listing",
  "play.listing.accurate": "Listing",
  "play.testing.closed": "Listing",
  "play.account.ready": "Listing",
  "macos.signing.developer-id": "Signing",
  "macos.hardened-runtime.enabled": "Signing",
  "macos.entitlements.get-task-allow": "Signing",
  "macos.entitlements.exceptions": "Signing",
  "macos.signing.nested-code": "Signing",
  "macos.bundle.info": "Notarization",
  "macos.notarization.workflow": "Notarization",
  "macos.notarization.accepted": "Notarization",
  "macos.privacy.resource-access": "Distribution",
  "macos.gatekeeper.quarantine-test": "Distribution",
  "macos.updates.renotarize": "Distribution",
  "ship.scan.complete": "Scan",
  "ship.secrets.clear": "Scan",
  "ship.ai.safeguards": "Audience",
  "ship.children.duties": "Audience",
  "ship.eu.consumer": "Audience",
};

const ORDER = {
  chrome: ["Package", "Permissions", "Listing", "Privacy", "Content"],
  firefox: ["Package", "Permissions", "Privacy", "Listing"],
  apple: ["Privacy", "Review", "Accounts", "Content"],
  google: ["Release", "Permissions", "Listing"],
  macos: ["Signing", "Notarization", "Distribution"],
  ship: ["Scan", "Audience"],
};

export function groupName(id) {
  const name = GROUP[id];
  if (!name) throw new Error(`No group for ${id}`);
  return name;
}

export function assertGroupsCoverCatalog() {
  for (const check of checks) {
    const name = groupName(check.id);
    if (!ORDER[check.store].includes(name)) {
      throw new Error(`${check.id} is in ${name}, which ${check.store} does not list`);
    }
  }
  const ids = new Set(checks.map((check) => check.id));
  for (const id of Object.keys(GROUP)) {
    if (!ids.has(id)) throw new Error(`Group entry ${id} is not in the catalog`);
  }
}

export function groupedChecks(store, { includeShip = false } = {}) {
  const stores = includeShip && store !== "ship" ? [store, "ship"] : [store];
  const order = includeShip && store !== "ship" ? [...ORDER[store], ...ORDER.ship] : ORDER[store];
  return order
    .map((name) => ({
      name,
      checks: checks.filter((check) => stores.includes(check.store) && groupName(check.id) === name),
    }))
    .filter((group) => group.checks.length > 0);
}
