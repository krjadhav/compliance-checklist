import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { recordAttestation } from "./attest.js";
import { checks } from "./catalog.js";
import { decorate, renderCatalogPage, renderReportHtml, renderText } from "./report.js";
import { scan } from "./run.js";
import { readVersion } from "./version.js";

export function parseArgs(argv) {
  const out = {
    positionals: [],
    json: false,
    strict: false,
    verbose: false,
    help: false,
    list: false,
    store: "auto",
    html: "",
    page: "",
    attest: "",
    result: "",
    evidence: "",
    by: "",
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      if (argv[i] == null) throw new Error(`${arg} needs a value`);
      return argv[i];
    };
    if (arg === "--json") out.json = true;
    else if (arg === "--strict") out.strict = true;
    else if (arg === "--verbose") out.verbose = true;
    else if (arg === "--help" || arg === "-h") out.help = true;
    else if (arg === "--list") out.list = true;
    else if (arg === "--store") out.store = next();
    else if (arg === "--html") out.html = next();
    else if (arg === "--write-page") out.page = next();
    else if (arg === "--attest") out.attest = next();
    else if (arg === "--result") out.result = next();
    else if (arg === "--evidence") out.evidence = next();
    else if (arg === "--by") out.by = next();
    else if (arg.startsWith("-")) throw new Error(`Unknown option ${arg}`);
    else out.positionals.push(arg);
  }
  return out;
}

function help(version) {
  return `pre-submit ${version}
Scan a project before you upload it to the App Store, Google Play, the Chrome Web Store, Firefox Add-ons, the Samsung Galaxy Store, the Amazon Appstore, the Microsoft Store, the Shopify App Store, or the VS Code Marketplace, ship a Safari web extension, or distribute a macOS app outside the Mac App Store.

node bin/pre-submit.mjs <project>
node bin/pre-submit.mjs <project> --json
node bin/pre-submit.mjs <project> --attest <id> --result pass --by agent --evidence "..."

Exit 0 when the verdict is CLEAR. Exit 1 when it is BLOCKED. Exit 2 when no project was found or the command was misused.
A clear checklist is not store approval.`;
}

function emit(args, payload, text) {
  if (args.json) {
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    return;
  }
  process.stdout.write(`${text}\n`);
}

export async function main(argv) {
  const version = readVersion();
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    emit({ json: false }, null, `pre-submit ${version}\n${error.message}`);
    return 2;
  }
  if (args.help) {
    emit(args, { tool: "pre-submit", version, help: help(version) }, help(version));
    return 0;
  }
  if (args.page) {
    await mkdir(path.dirname(path.resolve(args.page)), { recursive: true });
    await writeFile(args.page, renderCatalogPage(version));
    emit(args, { tool: "pre-submit", version, wrote: path.resolve(args.page) }, `Wrote ${args.page}`);
    return 0;
  }
  if (args.list) {
    const payload = { tool: "pre-submit", version, checks };
    emit(args, payload, [`pre-submit ${version}`, ...checks.map((check) => `${check.severity}\t${check.kind}\t${check.id}\t${check.title}`)].join("\n"));
    return 0;
  }

  const target = path.resolve(args.positionals[0] || process.cwd());
  if (args.positionals.length > 1) {
    emit(args, { tool: "pre-submit", version, error: "Pass one project path." }, `pre-submit ${version}\nPass one project path.`);
    return 2;
  }
  try {
    const info = await stat(target);
    if (!info.isDirectory()) {
      const message = `pre-submit ${version}\nNot a directory: ${target}`;
      emit(args, { tool: "pre-submit", version, error: message }, message);
      return 2;
    }
  } catch {
    const message = `pre-submit ${version}\nNo such directory: ${target}`;
    emit(args, { tool: "pre-submit", version, error: message }, message);
    return 2;
  }

  if (args.attest) {
    const check = checks.find((item) => item.id === args.attest);
    const recorded = await recordAttestation(target, check, {
      result: args.result,
      evidence: args.evidence,
      by: args.by,
    });
    if (!recorded.ok) {
      const message = `pre-submit ${version}\n${recorded.error}`;
      emit(args, { tool: "pre-submit", version, error: recorded.error }, message);
      return 2;
    }
  }

  const report = decorate(await scan(target, { store: args.store, strict: args.strict }), "pre-submit", target);
  if (args.html) {
    await mkdir(path.dirname(path.resolve(args.html)), { recursive: true });
    await writeFile(args.html, renderReportHtml(report));
  }
  const text = renderText(report, { verbose: args.verbose });
  emit(args, report, text);
  if (report.verdict === "CLEAR") return 0;
  if (report.verdict === "NOT_CHECKED") return 2;
  return 1;
}
