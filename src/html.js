export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

export const pageCss = `
:root {
  color-scheme: light dark;
  --bg: #f6f4ef;
  --ink: #1c1915;
  --muted: #5c564c;
  --line: #ddd6c8;
  --fail: #8f2d2d;
  --open: #8a5a12;
  --pass: #1f6b45;
  --card: #fffdf8;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #161410;
    --ink: #f3efe6;
    --muted: #c9c0b2;
    --line: #3a342c;
    --fail: #ffb4b4;
    --open: #f0c27a;
    --pass: #9ddeb8;
    --card: #221f1a;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font: 16px/1.5 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif;
  background: var(--bg);
  color: var(--ink);
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid var(--line);
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
}
h1 { font-size: 1.25rem; margin: 0; font-weight: 650; }
.version {
  margin-left: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.875rem;
}
main { padding: 1.25rem; max-width: 52rem; }
h2 { font-size: 1.05rem; margin: 1.5rem 0 0.5rem; }
p { margin: 0.4rem 0; }
.muted { color: var(--muted); }
.verdict { font-weight: 700; letter-spacing: 0.04em; }
.verdict.BLOCKED, .fail { color: var(--fail); }
.verdict.CLEAR, .pass { color: var(--pass); }
.verdict.NOT_CHECKED, .open, .warn { color: var(--open); }
article {
  border: 1px solid var(--line);
  background: var(--card);
  border-radius: 8px;
  padding: 0.75rem 0.9rem;
  margin: 0.6rem 0;
}
article h3 { margin: 0 0 0.25rem; font-size: 1rem; }
code, .id {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.85rem;
}
ol { margin: 0.3rem 0 0.3rem 1.2rem; padding: 0; }
a { color: inherit; }
`.trim();

export function renderHeader(title, version) {
  return `<header><h1>${escapeHtml(title)}</h1><p class="version">v${escapeHtml(version)}</p></header>`;
}

export function renderDocument(title, version, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
${pageCss}
</style>
</head>
<body>
${renderHeader(title, version)}
<main>
${body}
</main>
</body>
</html>
`;
}
