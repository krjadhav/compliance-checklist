# Install a store submission skill

Install the skill for the store you ship. The same zip works in Claude Code, Codex, Grok, and Kimi Code. The agent checks the project before upload and stops while the verdict is `BLOCKED`.

A clear result means this checklist is done. The store can still reject the submission. You need Node 20 or newer.

## Download one platform

| Store | Skill | Zip |
| --- | --- | --- |
| App Store | `checking-app-store` | [checking-app-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-app-store.zip) |
| Google Play | `checking-google-play` | [checking-google-play.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-google-play.zip) |
| Chrome Web Store | `checking-chrome-web-store` | [checking-chrome-web-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-chrome-web-store.zip) |
| Firefox Add-ons | `checking-firefox-add-ons` | [checking-firefox-add-ons.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-firefox-add-ons.zip) |
| Samsung Galaxy Store | `checking-samsung-galaxy-store` | [checking-samsung-galaxy-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-samsung-galaxy-store.zip) |
| macOS notarization | `checking-macos-notarization` | [checking-macos-notarization.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-macos-notarization.zip) |
| Amazon Appstore | `checking-amazon-appstore` | [checking-amazon-appstore.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-amazon-appstore.zip) |
| Microsoft Store | `checking-microsoft-store` | [checking-microsoft-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-microsoft-store.zip) |
| VS Code Marketplace | `checking-vscode-marketplace` | Next release |
| Shopify App Store | `checking-shopify-app-store` | [checking-shopify-app-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-shopify-app-store.zip) |
| Safari web extensions | `checking-safari-web-extensions` | [checking-safari-web-extensions.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/checking-safari-web-extensions.zip) |
| All platforms | `pre-submit` | [pre-submit.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.1/pre-submit.zip) |

Build the same zips from a clone:

```bash
git clone https://github.com/krjadhav/compliance-checklist.git
cd compliance-checklist
npm run pack
```

The zips land in `dist/`. Each archive's top folder is one skill, with `SKILL.md` inside it and the scanner beside it. Install that zip. Copying a `skills/` folder out of this clone leaves the scanner behind.

## Install it

Swap the zip name for the store you want. The examples use the App Store skill. On Windows, `~` is `C:\Users\<you>`. Start a new session after you unzip. The agent reads skills at startup.

### Claude Code

Every project on this machine:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.claude/skills
```

This repository only:

```bash
unzip ~/Downloads/checking-app-store.zip -d .claude/skills
```

`/checking-app-store` runs it. If a new skill does not appear, run `/reload-skills`.

Claude.ai and the Claude desktop app: open Customize, then Skills, choose Upload skill, and select the zip.

### Codex

Every project on this machine:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.agents/skills
```

This repository only:

```bash
unzip ~/Downloads/checking-app-store.zip -d .agents/skills
```

Codex also reads `~/.codex/skills` when that directory is your Codex home. `$checking-app-store` runs it. `/skills` lists what loaded.

### Grok

Every project on this machine:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.grok/skills
```

This repository only:

```bash
unzip ~/Downloads/checking-app-store.zip -d .grok/skills
```

Grok also reads `~/.agents/skills` and `~/.claude/skills`. `/checking-app-store` runs it.

### Kimi Code

Every project on this machine:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.kimi-code/skills
```

This repository only:

```bash
unzip ~/Downloads/checking-app-store.zip -d .kimi-code/skills
```

Kimi Code also reads `~/.agents/skills` and `.agents/skills`. `/skill:checking-app-store` runs it.

Codex, Grok, and Kimi Code share one user folder. Unzip there once if you use more than one of them:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.agents/skills
```

Claude Code does not read that folder. Unzip a second copy into `~/.claude/skills` for Claude.

## Use it

Ask the agent to check the app before you submit. It runs the scanner, edits what the code proves, and asks you only for items a person has to confirm. Demo passwords stay in the store console.

From an installed skill folder:

```bash
node scripts/pre-submit.mjs /path/to/app --store apple --json
```

From a clone of this repository:

```bash
node bin/pre-submit.mjs /path/to/app --store apple --json
```

Use `--store google`, `--store chrome`, `--store firefox`, `--store samsung`, `--store macos`, `--store amazon`, `--store microsoft`, `--store shopify`, `--store vscode`, or `--store safari` for the other skills. The macOS skill covers Developer ID signing, Hardened Runtime, and notarization for direct distribution outside the Mac App Store; it is not App Review. `pre-submit` can omit `--store` and scan every project it recognizes in the folder. A manifest with `browser_specific_settings.gecko` is detected as Firefox, and one with `browser_specific_settings.safari` (or a `SafariWebExtensionHandler`) as Safari. Pass `--store chrome` when that same package is the Chrome upload. An Android project is detected as Google Play; Galaxy Store is detected only from Samsung IAP or Galaxy Store tooling markers, and the Amazon Appstore only from Amazon Appstore SDK markers, so pass `--store samsung` or `--store amazon` for those uploads. A `Package.appxmanifest` is detected as Microsoft Store; pass `--store microsoft` for an EXE/MSI submission with no package manifest. A `shopify.app.toml` is detected as a Shopify app. A `package.json` with `engines.vscode` is detected as a VS Code extension. A Safari extension ships inside a containing app, so run the App Store skill on that app too: the safari checks cover the extension, not the whole listing.

| Exit | Verdict | What happens |
| --- | --- | --- |
| 0 | `CLEAR` | The agent shows you the warnings. Upload if you still want to. |
| 1 | `BLOCKED` | The agent keeps fixing and asking. It does not upload. |
| 2 | `NOT_CHECKED` | The command was misused, or that folder has no matching project. Pass the project path again. |

Each skill groups that store's checks, then the checks that apply to every store. `docs/index.html` is the same list in a browser. The version is at the top right.
