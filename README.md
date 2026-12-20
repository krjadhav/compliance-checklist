# Pre-submit

An agent runs this before uploading an iOS app, an Android app, a Chrome extension, or a Firefox add-on. Load `skills/pre-submit/SKILL.md` and follow it. The skill exits the scan at 0 only when every blocker is closed.

```bash
node bin/pre-submit.mjs /path/to/app --json
```

The command needs Node 20 or newer. It prints the checklist version. A clear result means this skill is done. The store can still reject the submission.
