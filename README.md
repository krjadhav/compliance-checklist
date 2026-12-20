# Check a build before you submit it

Run one command before you upload to the App Store, Google Play, or the Chrome Web Store. It exits 0 only when every blocker is closed. A clear result means this checklist is done. The store can still reject the submission.

```bash
node bin/pre-submit.mjs /path/to/app
```

You need Node 20 or newer. The command prints `pre-submit` and the version, then the verdict.

| Verdict | Exit | What you do |
| --- | --- | --- |
| `CLEAR` | 0 | Read the warnings, then upload if you still want to. |
| `BLOCKED` | 1 | Fix each failing blocker. Answer each open one. Scan again. |
| `NOT_CHECKED` | 2 | Point it at the app folder, or pass `--store chrome`, `apple`, or `google`. |

Add `--json` when a program will read the report. Add `--html report.html` for a page you can open. The version sits at the top right of that page.

## Ask an agent to run it

Point the agent at `skills/pre-submit/SKILL.md` before it uploads. The agent scans, edits what the code proves, asks you what only you know, and stops while the verdict is `BLOCKED`.

A demo login, a signed agreement, and a screenshot are questions for a person. The report names each one. Passwords stay in the store console. The attestation says where they live.

Evidence is saved in the app folder at `.pre-submit/attestations.json`. Add that path to the app's gitignore.

## The list

`docs/index.html` is the same list the command enforces, for a person to read. `node bin/pre-submit.mjs --list` prints it in the terminal.

The scanner can see a manifest, a permission, a purpose string, a target API level, and a secret left in the tree. It cannot watch a reviewer tap through the app.
