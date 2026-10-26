# Necronomicon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline, in current directory and branch.

**Goal:** Complete the live printed Necronomicon action.
**Architecture:** Existing Tome test/payment and two version-neutral gainSpell calls; only payment handler owns fallible reward propagation.
**Tech Stack:** TypeScript, pnpm10.28.0, Vitest3.2.7, Nuxt4.5.2, Playwright1.63.0; installed versions inspected.
**Spec:** docs/superpowers/specs/2026-10-26-necronomicon-design.md

## Global Constraints
Server canonical; pure engine; physical copies private; no dependencies/worktree/push/merge/publish. Existing dirty source foundations excluded from commit. Self-review and self-approval explicitly authorized.

## Review Focus
- Second gain failure must roll back the first gain/payment/action/decision.
- Restored payment must bind original unique physical source and exact descriptor.
- Duplicate/last available kind must use evolving inventory and never grant duplicates.
- Decline/failed test must not require random Spell gain or pay Sanity.
- Production room randomness and private projection must support the live command.

### Task 1: Complete vertical action
Files: content artifacts.ts, protocol index.ts and test, engine index.ts (own patch only) and new necronomicon.test.ts, web app.vue, new server test/fixture and browser config/spec.
Interfaces: existing validateTomeAction/finishSkillTest; gainSpell(state, playerId, {type: random}, content, context): CommandResult; existing USE_ARTIFACT_ACTION and artifact_payment.
- [x] Write engine and protocol RED tests for admission, test/payment, two gains and rollback, restored source, finite inventory and unauthorized choices; run package-cwd Vitest and confirm missing behavior.
- [x] Add exact content descriptor and command ID; extend Tome test/payment with necronomicon:accept/skip. Chain gainSpell results; propagate error before merging private inventory/events; pay and complete once. Add tray action.
- [x] Run focused engine/protocol tests; diagnose actual failures, then GREEN.
- [x] Add live two-peer production-room test and dedicated browser fixture/config/spec; verify owner denial, JSON/reconnect, physical privacy and retained usage. Run serial browser configs.
- [x] Fresh-context final review; reproduce substantive findings RED and fix GREEN.
- [x] Sequential pnpm lint/typecheck/test/build, real multiplayer and default/Norman/Spell/dedicated browser configs, inspect diff, reverse-check exact own patches, scoped commit; update memory.
Expected: focused/action integration and required checks all pass; no coverage promotion.

## Self-review
All spec requirements map to Task1; no independent work delegated. Self-approved 2026-10-26. Optional payment means the audit's potential finalizer conversion is unnecessary; failure propagation remains in existing CommandResult decision branch.

## Execution ledger
- Baseline20a91b0; predecessor completed with memory; no active shared worker. Dirty index.ts/GameRoom.test.ts and unrelated untracked files preserved; snapshots in .superpowers/necronomicon.

- RED23/23 engine action tests failed at missing Tome admission; protocol RED1/22. GREEN78/78 Tome/action then121/121 with physical Spell/Artifact lifecycle. Initial decline fixture deleted inventory and hit intentional global invariant; corrected to valid inventory and empty reward RNG. Existing two Tome unsupported fixtures now use still-unsupported Gate Box.
- Real room initial sandbox fetch failure; permitted loopback reached stale-version assertion (actual established code STALE_STATE), fixture corrected; GREEN2/2 including actual reconnect and production second-gain shuffle.
- Browser initial fixture retained unsupported Mark starting possessions; existing guard correctly blocked before dice. Return those Assets to deck in fixture, then GREEN1/1 (14.7s); assertion for two visible Spell fronts added for final browser run.
- Initial lint found server test API typing (waitForMessage takes no type args; map tuple needs annotation); corrected test types. Sequential lint5/5 (3cached),typecheck5/5 (0cached). Initial full test engine2501 passed but sandbox multiplayer fetch failed; identical permitted loopback retry underway.

- Sole fresh-context reviewer /root/review_necronomicon: no actionable findings/minors/declined judgments; inspected actual front and all scoped changes; independently78/78. Author scan SHA2565E8AF67D8AA840D217A81AB6EEEAD6AB21BB6ECC40E7CC599988AFD327D2F99E. No product changes after review.
- Final sequential checks: lint5/5 (3cached),typecheck5/5 (0cached),test8/8 permitted retry (5cached; engine2501/content167/protocol23 cached from fresh initial run, server391 fresh),build5/5 permitted retry (4cached; web fresh). Initial build Nitro EPERM mkdir .output/server/node_modules/nostics; identical permitted retry succeeded, no product repair.
- Strictly serial Playwright default7/7 (31.8s),Norman2/2 (16.6s),Spell2/2 (19.1s),Necronomicon1/1 (14.5s). Own final browser asserts Spells2 plus payment/reload/privacy/retained usage. Logs .superpowers/necronomicon.
- Task1 complete: scoped diff reviewed, staged whitespace clean and both exact already-applied source patches ordinary reverse --check pass. Historical dirty index/GameRoomTest stay outside commit; full checks certify combined workspace. No implementation deviations, no outstanding review findings. Integration follows explicit authorization: local scoped commit only; current branch retained. No worktree/dependencies/schedule/push/merge/publish changes.
- Next: inspect a remaining complete printed Artifact action (candidate Flute of the Outer Gods) against real rule sources, costs, special Monster defeat and existing callers before design. Eight Artifacts remain unsupported; green05 closed, Mythos28/51/Cthulhu24/24 unchanged. Do not repeat the completed audit or this action; green09/yellow19 rulings independent.
