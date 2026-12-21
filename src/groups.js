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
  "cws.permissions.optional-runtime": "Permissions",
  "cws.permissions.request-gesture": "Permissions",
  "cws.permissions.host-warnings": "Permissions",
  "cws.permissions.activetab-fit": "Permissions",
  "cws.permissions.net-request": "Permissions",
  "cws.permissions.sidepanel-offscreen": "Permissions",
  "cws.permissions.warning-update": "Permissions",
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
  "apple.privacy.collect-definition": "Privacy",
  "apple.privacy.data-types-purposes": "Privacy",
  "apple.privacy.third-party-sdks": "Privacy",
  "apple.privacy.tracking-label": "Privacy",
  "apple.privacy.manifest-consistency": "Privacy",
  "apple.privacy.report-reconciliation": "Privacy",
  "apple.privacy.webview-ip": "Privacy",
  "apple.privacy.deletion-label": "Privacy",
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
  "play.data.types-purposes": "Permissions",
  "play.data.collection-vs-sharing": "Permissions",
  "play.data.encryption-transit": "Permissions",
  "play.data.permission-signals": "Permissions",
  "play.data.deletion-request": "Permissions",
  "play.data.sdk-third-party": "Permissions",
  "play.data.families-interplay": "Permissions",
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
  samsung: ["Release", "Permissions", "Privacy", "Listing"],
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
