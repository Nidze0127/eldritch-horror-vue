# Silver Key Buying Information implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in this directory/branch.

**Goal:** Complete Buying Information reroll discount.
**Architecture:** silver-key-information checkpoint composes existing Mythos validation and payment runtime.
**Tech Stack:** installed Colyseus0.18.5, Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-information-design.md

## Constraints / review focus
No global admission, packages, worktree, schedule or publication changes. Source absence, whole-test deletion, shared spent usage, final reward once, Trish zero-Clue interaction must be covered. Historical dirty originals preserved at .superpowers/silver-key-information.

## Task 1: Complete caller
- [x] RED new packages/engine/test/silver-key-information.test.ts covers the spec.
- [x] GREEN new silver-key-information.ts exports keyInformationCheckpointValid(state,content):boolean and sealKeyInformationResult(result,content):CommandResult. index field/clone/export/preflight/seal/options/payment. buying-information.ts filters only validated Key for this caller and guards actual original Trish pool. GameRoom restoration validates before mutation.
- [x] Focused tests and actual two-peer reconnect/restoration/tamper/isolation/private omission.
- [x] One fresh-context reviewer; material finding reproduction then correction.
- [x] Sequential pnpm lint/typecheck/test/build; serial default/Norman/Spell Playwright.
- [x] Docs, own diff/patch reverse checks, scoped commit, memory and next candidate.

Self-review: all spec requirements mapped to Task1; interfaces and lifecycle compatible. Self-approved under explicit user override of interactive gates/worktree. No implementer delegation.

## Execution ledger
Initial status/diff/history and predecessor completion checked; versions inspected and actual Key scan viewed. Existing shared index/GameRoomTest already dirty; baselines saved before edits. Other foreign doc/scratch preserved. Checks certify combined workspace, not clean checkout lacking historical applied patches.

RED6/6 for unsupported held Key/missing absence binding -> GREEN6/6, supplemental8/8 cover consumed usage after failed final physical reward/retry and Blessed/Cursed multi-Clue paid choices. Focused57/57 before two supplements. Sole fresh-context static reviewer /root/review_key_information found no actionable material bugs; no runtime checks by reviewer. Two-client tests2/2 with permitted loopback after sandbox fetchfailed. Full engine2977 passed; full server423pass/2fail exposed old synthetic lobby fixtures missing initial round/Artifact setup. Existing initial-only helper added; never repairs/reseals restoration. Serial targeted old/new tests exposed intermittent initial physical Mythos duplication after real randomized START_GAME: selected current green01 still in shuffled deck. Diagnostic host command error reproduced physical overlap; fixture now removes exact card from initial deck before setting it current, no product runtime fix. No config/timeout changes.

After initial-only fixture correction: four serial runs x four old/new room tests pass. Final sequential lint5/5(3cached), typecheck5/5(4cached), permitted test8/8(7cached): engine2977/content176/protocol25/server425fresh21s; build5/5(4cached), all exit0. Serial fresh-server CI=1 Playwright default7/7(34.7s), Norman4/4(23.8s), Spell2/2(20.8s), all exit0. No product edits after sole reviewer; only test/document additions.

Same sole reviewer incrementally confirmed final test-only additions, no material issues. No second reviewer. Author reviewed staged diff/whitespace and both exact already-applied patches reverse --check pass. 13 own initially-clean/new files staged; dirty source originals remain excluded. Foreign lightning doc SHA2565172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged; scratch and two foreign exec docs preserved. User overrides interactive approval/worktree/shell workflow; self-approval and inline Windows ledger used. No packages/config/timeouts/PR/push/merge/publication/worktree/schedule changes.

Next candidate: bounded Arrests Made in Murder Case Influence test discount. Read actual card and existing arrests seat/test/Weapon discard/Detained continuation before design; bind spent Key usage through all later stages and remaining seats. Other shared encounter/Patrolling/condition test consumers and independent Other World reroll/co-possession/transport still block acquisition. Do not repeat completed Buying Information/Rest/Tome/Spell/Acquire/group/Norman/Nightmares/Statue or prior audits/contracts. All historical patches already applied.
