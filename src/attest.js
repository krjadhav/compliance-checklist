import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function attestPath(root) {
  return path.join(root, ".pre-submit", "attestations.json");
}

export async function readAttestations(root) {
  try {
    const raw = await readFile(attestPath(root), "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || typeof parsed.items !== "object") {
      return { version: 1, items: {} };
    }
    return { version: 1, items: parsed.items };
  } catch (error) {
    if (error.code === "ENOENT") return { version: 1, items: {} };
    throw new Error(`Could not read ${attestPath(root)}: ${error.message}`);
  }
}

function missingEvidence(check, evidence) {
  const hay = evidence.toLowerCase();
  const missing = (check.evidence_includes || []).filter((token) => !hay.includes(token.toLowerCase()));
  const any = check.evidence_includes_any || [];
  const anyOk = any.length === 0 || any.some((token) => hay.includes(token.toLowerCase()));
  return { missing, anyOk, any };
}

export function validateAttestation(check, { result, evidence, by }) {
  if (!check) return "Unknown check id.";
  if (!["pass", "fail", "na"].includes(result)) return "Result must be pass, fail, or na.";
  if (!["agent", "human"].includes(by)) return "By must be agent or human.";
  const text = String(evidence || "").trim();
  if (text.length < 24) return "Evidence needs at least 24 characters.";
  if (check.attest_by === "human" && by !== "human") {
    return "A person has to confirm this. Ask them, then record it with --by human.";
  }
  if (result === "na" && !check.allow_na) return "This check cannot be marked not applicable.";
  if (result === "pass" && check.kind === "auto" && check.overridable === false) {
    return "An attestation cannot clear this. Change the project and scan again.";
  }
  const { missing, anyOk, any } = missingEvidence(check, text);
  if (missing.length) return `Evidence must mention: ${missing.join(", ")}.`;
  if (!anyOk) return `Evidence must mention one of: ${any.join(", ")}.`;
  return "";
}

export async function recordAttestation(root, check, input) {
  const error = validateAttestation(check, input);
  if (error) return { ok: false, error };
  const current = await readAttestations(root);
  current.items[check.id] = {
    result: input.result,
    evidence: String(input.evidence).trim(),
    by: input.by,
    at: new Date().toISOString(),
  };
  const file = attestPath(root);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(current, null, 2)}\n`);
  return { ok: true, file };
}
