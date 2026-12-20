---
name: pre-submit
description: Run the store submission checklist before uploading an iOS app, an Android app, a Chrome extension, or a Firefox add-on. Use when the user is about to submit, ship, publish, or upload to the App Store, Google Play, the Chrome Web Store, or Firefox Add-ons (AMO), or when they ask for a compliance check, a rejection review, or a pre-submit scan.
---

# Pre-submit

You run this. Do not hand the user the checklist to fill in. Ask the user only when a report item says `kind` is `human`.

Run it before any store upload, including `eas submit`, `fastlane`, `xcrun altool`, `xcrun notarytool`, a Gradle publish, a Play Console upload, and a Chrome Web Store publish call. Do not run those commands while this skill's verdict is `BLOCKED`.

The checks live in the scanner. Read them from its JSON. Do not reconstruct the list from memory.

```bash
node bin/pre-submit.mjs <project> --json
```

`<project>` is the folder that holds the Xcode project, the Android app, or the extension. Run the command from this repository.

## Exit codes

- `0` and `"verdict": "CLEAR"` means this checklist is done. The store can still reject the submission. Show the user the warnings, then upload only if they still want to.
- `1` and `"verdict": "BLOCKED"` means do not upload.
- `2` means the command was misused, or the folder has no Chrome or Firefox extension, iOS app, or Android app. Ask which store, then rerun with `--store chrome`, `--store firefox`, `--store apple`, or `--store google`. A manifest with `browser_specific_settings.gecko` is detected as Firefox; pass `--store chrome` explicitly for a cross-browser package you are uploading to Chrome.

## While the verdict is BLOCKED

Use the `items` array. Skip items whose `status` is `pass`, `na`, or `skip`.

1. `status` is `fail` and `overridable` is false. Edit the project. The `detail` names the file. Do not attest over it.
2. `status` is `fail` and `overridable` is true. Edit the project, or attest `pass` with evidence a reviewer could check.
3. `status` is `open` and `kind` is `agent`. Do the steps in `do`, then attest. Use `na` only when `allow_na` is true.
4. `status` is `open` and `kind` is `human`. Ask the user one question. Record their answer with `--by human`. Do not invent the answer.

If the attest command rejects the evidence, add the words it asks for and run it again.

```bash
node bin/pre-submit.mjs <project> --attest <id> --result pass --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result na --by agent --evidence "..."
node bin/pre-submit.mjs <project> --attest <id> --result pass --by human --evidence "..."
```

Do not put passwords, tokens, or private keys in the evidence. Name the place they live, such as the review notes in the store console.

Attestations are written to `<project>/.pre-submit/attestations.json`. Keep that directory out of the app's git history.

Scan again after the edits. Upload only when the command exits 0.
