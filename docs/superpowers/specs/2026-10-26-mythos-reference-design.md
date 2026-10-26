# Current Mythos reference reconciliation

## Intent
Remove contradictory current-state claims from docs/rules/base-game-mythos.md. The source already has25 typed Event texts, but the reference also says22 and20, leaves31 texts untyped, and describes live Omen/icon dispatch as future work. These contradictions can cause completed implementation to be repeated or unsupported cards to be admitted prematurely.

## Scope and constraints
Documentation only. Derive a single ID/title/effect inventory from packages/content/src/mythos.ts and check each effect's engine dispatch and server content wiring. Describe the actual ordered icon flow, owner choices, guarded Reckoning, replacement timing and blue/ongoing exclusions. Separate verified scans, typed text and full-session readiness. Retain valid physical supply, prevention and awakening boundaries; link detailed architecture records for the latest Events instead of duplicating their implementation history.

Historical dirty index.ts/GameRoom.test.ts and two untracked exec records must remain byte-identical and unstaged. No packages, gameplay changes, worktree, push, merge, publication or schedule changes. Verification certifies the combined workspace with already-applied historical patches, not a clean checkout.

## Approaches and decision
1. Patch only the three counts: cheapest, but leaves false lifecycle and missing Event claims.
2. Reconcile the one current reference against content/dispatch and replace the long incomplete prose roster with an exact stable-ID table: selected by agent under delegated approval; coherent and bounded.
3. Rewrite all historical status documents: rejected because their dated counts record prior iterations and are not the current reference.

## Acceptance
The current reference lists exactly all25 typed IDs/titles, counts26 remaining texts, and does not call typed text unrestricted execution. Live ADVANCE_MYTHOS and its first-icon transaction are described as live; unsupported blue icons/text and Condition/Monster/possession Reckoning remain explicit. No new rule interpretation or runtime support is claimed. Existing Mythos content/lifecycle tests, real room smoke and sequential required full/browser checks verify the sources used. One fresh-context reviewer checks prose against code. Any prose findings are corrected against that evidence; no artificial production RED/GREEN is needed when no production code changes.

## Self-review and approval
Self-reviewed26 October2026: scope is one current reference, all claims have local code/test evidence, no unresolved gameplay ruling is required. Self-approved per automation instruction. World Shakes empty-deck Search remains pending and local to that candidate; this work does not settle it. Cost of choosing this slice: no new executable card this iteration.
