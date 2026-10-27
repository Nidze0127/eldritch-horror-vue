# Silver Key Puzzle Box Rest implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current directory/branch.

**Goal:** Complete bounded Rest test discount.
**Architecture:** Dedicated silver-key-rest checkpoint composed with existing payment and Rest flow.
**Tech Stack:** TypeScript, installed Colyseus0.18.5/Nuxt4.5.2/Vitest3.2.7/Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-rest-design.md

## Constraints and review focus
Preserve dirty originals, source absence, remaining sources, deck top, spent usage, original dice, early RNG and Trish boundary. No packages/worktree/push/merge/publication/schedule changes. One final fresh-context reviewer.

## Task 1
- [x] RED packages/engine/test/silver-key-rest.test.ts behavioral cases.
- [x] GREEN silver-key-rest.ts: keyRestCheckpointValid(state,content):boolean and sealKeyRestResult(result,content):CommandResult; index private field/export/preflight/seal/options/payment/guard; GameRoom restoration before mutation.
- [x] Focused engine and real-room owner/reconnect/JSON/tamper/privacy/isolation tests.
- [x] Sole independent fresh-context reviewer; material findings RED/GREEN.
- [x] Sequential lint/typecheck/test/build and serial default/Norman/Spell Playwright.
- [x] Docs/diff/reverse patch checks/scoped commit/memory.

Self-review: spec mapped to Task1; interfaces consistent. Self-approved inline. User overrides interactive gates/worktree. Predecessor197eeb3 completed with memory; no overlap. Baselines .superpowers/silver-key-rest. Prior dirty index/GameRoomTest/lightning/foreign scratch preserved.

## Execution ledger
Author visually viewed actual Key and Puzzle Box scans. RED5/5 (unsupported held Key/missing binding) -> GREEN5/5; supplemental JSON/remaining source/absence cases7. Original manual pending-rest private clone omitted field: regression reproduced, preserved until completion. Initial narrow lifecycle detection could omit mandatory checkpoint after Box removed: author regression RED1/7 -> fix all pendingRest. Same sole fresh-context static reviewer initially no findings, incremental review identified P1 combined deletion of pendingRest+binding while Witch Doctor decision remained; reproduced RED1/7, include decision kind/continuations as independent detection -> GREEN262/262 focused. No second reviewer. Minor scope consequence: production old Witch Doctor Rest checkpoint missing continuation now fails closed, minimal Key-absent catalogs retain compatibility; documented as own implementation decision.

Full engine initially7fail: six synthetic Puzzle Box fixtures lacked initial round/Key ledger and Sword/Gun physical Clue catalogs. Initial-only setup corrected; Mask retained real board Clue catalog. Statue tamper expected earlier ARTIFACT_UNAVAILABLE. Full engine2969 pass. Full server419pass/4fail: old synthetic lobby Rest fixtures missing Artifact/round setup, Box directly forged post-roll dice. Added initial-only prepareRestFixture using canonical supply/Clues and authoritative deterministic RNG, preserve preconfigured top card. No restoration repair/reseal. Targeted real-room6/6 including new two-client cases, JSON/tamper/reconnect/replay/private omission/isolation and old Box/Witch continuation cases. Sandbox room fetch-failed; permitted loopback used.

User overrides skill shell scripts/worktree/interactive gates; manual Windows ledger, self-approval and inline execution used. No new packages/config/timeouts/schedule/publication changes. Final sequential lint5/5(4cached),typecheck5/5(4cached),permitted test8/8(7cached):engine2969/content176/protocol25/server423fresh21s,build5/5(4cached),all exit0. Serial fresh-server CI=1 permitted Playwright default7/7(34.3s),Norman4/4(23.5s),Spell2/2(20.7s),all exit0. Same sole reviewer statically confirmed P1 fixed, no further findings. No second reviewer.

Final own diff staged/reviewed: 16 initially-clean/new files only. Historical dirty index.ts and GameRoom.test.ts excluded; exact own already-applied patches reverse --check pass. Index patch uses one-line context to preserve valid unified patch markers without whitespace warnings; no gameplay edit. Foreign lightning doc SHA2565172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged; foreign scratch/two exec docs preserved. Verification certifies combined dirty workspace, not clean checkout without applied prerequisites. No PR/push/merge/publish/worktree/packages/config/timeouts/schedule changes. Scoped local commit and memory finalize this iteration.

Next: remaining shared encounter/Mythos/condition test consumers with exact test/source/continuation/restoration bindings and narrow Trish/ambush boundaries. Independent Other World per-test ability and co-possession/transport remain before Key acquisition admission. Do not repeat completed Rest/Tome/Spell/Acquire/group/Norman/Nightmares/Statue. All historical patches already applied.
