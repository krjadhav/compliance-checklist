import { checks } from "./catalog.js";

function inScope(check, stores) {
  if (check.store === "ship") return stores.length > 0;
  return stores.includes(check.store);
}

export function evaluate({ stores, autoResults, attestations, strict = false }) {
  const items = [];
  for (const check of checks) {
    if (!inScope(check, stores)) continue;
    const att = attestations.items?.[check.id];
    const base = {
      id: check.id,
      store: check.store,
      severity: check.severity,
      kind: check.kind,
      title: check.title,
      why: check.why,
      do: check.do,
      pass: check.pass,
      review_code: check.review_code || "",
      source: check.source || "",
      overridable: Boolean(check.overridable),
      allow_na: Boolean(check.allow_na),
      attest_by: check.attest_by || (check.kind === "human" ? "human" : "agent"),
      evidence_includes: check.evidence_includes || [],
      evidence_includes_any: check.evidence_includes_any || [],
    };
    let status = "open";
    let detail = "";
    let evidence = "";
    let overridden = false;

    if (check.kind === "auto") {
      const auto = autoResults[check.id] || { status: "skip", detail: "Checker did not run." };
      if (auto.status === "fail" && check.overridable && att?.result === "pass") {
        status = "pass";
        overridden = true;
        evidence = att.evidence;
        detail = auto.detail;
      } else {
        status = auto.status;
        detail = auto.detail || "";
        if (auto.status === "fail" && att?.result === "pass" && !check.overridable) {
          detail = `${detail}\nAn attestation cannot clear this. Change the project.`;
        }
      }
    } else if (!att) {
      status = "open";
    } else if (att.result === "na" && !check.allow_na) {
      status = "fail";
      detail = "This check cannot be marked not applicable.";
      evidence = att.evidence;
    } else {
      status = att.result === "na" ? "na" : att.result;
      evidence = att.evidence;
    }

    items.push({ ...base, status, detail, evidence, overridden });
  }

  const blocking = (item) => item.status === "fail" || item.status === "open";
  const blockers = items.filter((item) => item.severity === "blocker" && blocking(item));
  const warnings = items.filter((item) => item.severity === "warning" && blocking(item));
  let verdict = "CLEAR";
  if (stores.length === 0) verdict = "NOT_CHECKED";
  else if (blockers.length > 0 || (strict && warnings.length > 0)) verdict = "BLOCKED";

  const counts = { fail: 0, open: 0, warn: 0, pass: 0, na: 0, skip: 0 };
  for (const item of items) {
    if (item.severity === "warning" && blocking(item)) counts.warn += 1;
    else if (item.status === "fail") counts.fail += 1;
    else if (item.status === "open") counts.open += 1;
    else if (counts[item.status] != null) counts[item.status] += 1;
  }

  return { items, verdict, counts, blockers, warnings };
}
