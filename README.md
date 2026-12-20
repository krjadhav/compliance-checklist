# Install a store submission skill

Install the skill for the store you ship. The agent checks the project before upload and stops while the verdict is `BLOCKED`.

A clear result means this checklist is done. The store can still reject the submission. You need Node 20 or newer.

## Download one platform

| Store | Skill | Zip |
| --- | --- | --- |
| App Store | `checking-app-store` | [checking-app-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.0/checking-app-store.zip) |
| Google Play | `checking-google-play` | [checking-google-play.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.0/checking-google-play.zip) |
| Chrome Web Store | `checking-chrome-web-store` | [checking-chrome-web-store.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.0/checking-chrome-web-store.zip) |
| Firefox Add-ons | `checking-firefox-add-ons` | [checking-firefox-add-ons.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.0/checking-firefox-add-ons.zip) |
| All four | `pre-submit` | [pre-submit.zip](https://github.com/krjadhav/compliance-checklist/releases/download/v0.4.0/pre-submit.zip) |

Build the same zips from a clone:

```bash
git clone https://github.com/krjadhav/compliance-checklist.git
cd compliance-checklist
npm run pack
```

The zips land in `dist/`. Each archive's top folder is one skill, with `SKILL.md` inside it and the scanner beside it. Install that zip. Copying a `skills/` folder out of this clone leaves the scanner behind.

## Install it

Claude Code, every project on this machine:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.claude/skills
```

Claude Code, this repository only:

```bash
unzip ~/Downloads/checking-app-store.zip -d .claude/skills
```

Other agents that read Agent Skills, including Codex:

```bash
unzip ~/Downloads/checking-app-store.zip -d ~/.agents/skills
```

Use `.agents/skills` inside a repository when the skill should travel with that project. Swap the zip name for the store you want. On Windows, `~/.claude` is `C:\Users\<you>\.claude`.

Claude.ai and the Claude desktop app: open Customize, then Skills, choose Upload skill, and select the zip. The archive's top level is the skill folder, and `SKILL.md` is inside it.

In Claude Code, `/checking-app-store` runs that skill. If a new skill does not appear, run `/reload-skills`.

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

Use `--store google`, `--store chrome`, or `--store firefox` for the other skills. `pre-submit` can omit `--store` and scan every project it recognizes in the folder. A manifest with `browser_specific_settings.gecko` is detected as Firefox. Pass `--store chrome` when that same package is the Chrome upload.

| Exit | Verdict | What happens |
| --- | --- | --- |
| 0 | `CLEAR` | The agent shows you the warnings. Upload if you still want to. |
| 1 | `BLOCKED` | The agent keeps fixing and asking. It does not upload. |
| 2 | `NOT_CHECKED` | The command was misused, or that folder has no matching project. Pass the project path again. |

Each skill groups that store's checks, then the checks that apply to every store. `docs/index.html` is the same list in a browser. The version is at the top right.
