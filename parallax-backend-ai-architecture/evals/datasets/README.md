# PARALLAX evaluation dataset policy

All committed cases must be synthetic, public/licensed or explicitly approved and anonymized. Never commit customer source code, secrets, prompt logs or private API specifications without explicit written permission and a retention/data-use decision.

Each JSONL case should include:
- stable `case_id`;
- task kind and prompt/schema versions;
- deterministic ground-truth change/impact state;
- allowed evidence IDs;
- expected abstention/uncertainty behavior;
- prohibited unsupported claims;
- expected recommendation or acceptable enum set;
- evaluator metadata and review status.

A model or prompt release is blocked on invented evidence IDs, confidence upgrades, path escapes, ungrounded claims or false verification statements.
