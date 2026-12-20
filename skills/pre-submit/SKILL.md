---
name: pre-submit
description: Run the store submission checklist before uploading an iOS app, an Android app, or a Chrome extension. Use when the user is about to submit, ship, publish, or upload to the App Store, Google Play, or the Chrome Web Store, or when they ask for a compliance check, a rejection review, or a pre-submit scan.
---

# Pre-submit checklist

Run this before any store upload. The checklist lives in the scanner. Do not restate or skip items from memory.

From this repository:

```bash
node bin/pre-submit.mjs <project> --json
```

`<project>` is the folder that holds the Xcode project, the Android app, or the extension.

## Exit codes

- `0` and `verdict: "CLEAR"`: the checklist is done. The store can still reject the submission.
- `1` and `verdict: "BLOCKED"`: do not upload.
- `2`: the command was misused, or no Chrome extension, iOS app, or Android app was found. Ask which store, then rerun with `--store chrome`, `--store apple`, or `--store google`.

## While the verdict is BLOCKED

Work the `items` array. Ignore passed items.

1. `status` is `fail` and `overridable` is false. Change the project. Do not attest over it. The `detail` names the file.
2. `status` is `fail` and `overridable` is true. Fix the project, or attest `pass` with evidence a reviewer could check.
3. `status` is `open` and `kind` is `agent`. Do the steps in `do`, then attest. Use `na` only when `allow_na` is true.
4. `status` is `open` and `kind` is `human`. Ask the person. Record their answer with `--by human`. Do not invent it.

The command rejects evidence that misses the required words. Fix the evidence and run the same command again.

```bash
node bin/pre-submit.mjs <project> --attest <id> --result pass --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result na --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result pass --by human --evidence "..."
```

Do not write passwords, tokens, or private keys in the evidence. Say where the credential lives, such as the review notes in the store console.

Attestations are written to `<project>/.pre-submit/attestations.json`. Keep that directory out of the app's git history.

Scan again after each batch of fixes. Upload only when the command exits 0.

Read every warning to the person before that upload. `--strict` treats warnings as blockers.
