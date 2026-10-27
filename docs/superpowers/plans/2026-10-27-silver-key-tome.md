# Silver Key Tome implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current directory/branch.

**Goal:** Complete Tome discounted rerolls without Key admission.
**Architecture:** Existing payment; dedicated silver-key-tome checkpoint; bounded artifact test applicability.
**Tech Stack:** TypeScript, Colyseus0.18.5/Nuxt4.5.2/Vitest3.2.7/Playwright1.63.0, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-tome-design.md

## Constraints and review focus
No worktree/packages/push/merge/publish/schedule changes. Historical dirty sources excluded except exact own applied patches. Check original source after test completion, absent-source injection, early RNG and Trish stage/pool. One sole clean-context final reviewer.

## Task 1: Shared Tome lifecycle
- [x] RED behavioral packages/engine/test/silver-key-tome.test.ts in package cwd. Expected unsupported held Key/absent checkpoint failures.
- [x] GREEN silver-key-tome.ts and index private/preflight/seal/options/payment/applicability; GameRoom restoration. Preserve later source and rewards.
- [x] Focused engine and registered SilverKeyTome real-room tests; expected all pass.
- [x] One fresh-context reviewer; significant findings RED/GREEN.
- [x] Sequential pnpm lint/typecheck/test/build and serial default/Norman/Spell Playwright; expected exit0.
- [x] Docs/diff/exact own patch reverse checks/scoped commit/memory.

Self-review: Task1 covers spec; no shared interface conflicts between tasks. Self-approved inline.

## Execution ledger
Predecessor01a17c78 completed35f37ad; memory08:39Z finalized. No active predecessor/overlap. Read AGENTS/CODEX/current payment/dependency/Tome docs and source, installed versions, status/diff/history. Existing dirty index/GameRoomTest/lightning and foreign scratch/execdocs preserved. Baselines .superpowers/silver-key-tome. User overrides worktree and interactive design gates with explicit inline/self-approval instructions. Windows manual ledger/brief workflow replaces shell skill scripts. Pre-flight: no shared interfaces between tasks.

RED12/13: unsupported held Key and absent-binding consistency; GREEN13/13 after shared payment/checkpoint integration. All four reward lifecycles and refusal pass.

Full engine exposed114 failures in5 old production-catalog fixtures, mostly missing initial round/Key ledger and2missing Clue catalogs. Corrected only initial fixture setup, never restoration. New source binding correctly rejects formerly fabricated post-roll pool/Sanity mutations: supply scenarios moved before start; forged-save decline now expects rejection; completed private state comparison excludes retired checkpoint. Focused195/195. Sandbox room2fetchfailed, permitted2/2 including JSON/owner/reconnect/replay/isolation/private omission.

Supplemental rollback test uses existing invalid drawn-token validation (not new RNG hardening) and proves later failure preserves the consumed discount, then retry succeeds:14/14. Lint caught impossible hypothetical Lore skill_bonus branch (descriptor supports influence/strength only); removed impossible branch before final checks. Sole clean-context static reviewer /root/review_key_tome: no actionable material findings; inspected all requested bindings/guards/continuations, no tests/servers/edits. Author viewed scan; reviewer did not view card. No second reviewer. Final lint5/5 and typecheck5/5 exit0.

Full test initial engine2962 passed; server414pass/7fail: old lobby Tome fixtures omitted round/physical Artifact/Clue setup and directly forged post-roll dice/options. Initial-only prepareTomeFixture uses existing initial helper and authoritative deterministic RNG; no restoration repair/reseal. Targeted7/9 then retired-checkpoint comparison corrected for De Vermis. Sword source regression retains identical Clue catalog across start/resume to isolate physical Sword rejection. No runtime edits after independent review.

Task1 complete: final sequential lint5/5(3cached), typecheck5/5(3cached), permitted test8/8(5cached):engine2962/content176/protocol25/server421(22s), permitted build5/5(3cached); all exit0. Serial fresh-server CI=1 permitted Playwright default7/7(29.5s),Norman4/4(23.7s),Spell2/2(20.6s), all exit0. Only indentation-only cleanup after full checks. No new packages/config/timeouts. Logs .superpowers/silver-key-tome.

Final review/diff: own initially-clean/new files only, dirty index/GameRoomTest excluded. Exact already-applied patches under docs/superpowers/patches/2026-10-27-silver-key-tome-{index,GameRoomTest}.patch reverse --check passes; NEVER apply twice. Foreign lightning-doc SHA2565172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged; foreign scratch/execdocs preserved. Full verification certifies combined dirty workspace, not clean checkout lacking historical applied prerequisites. Local scoped commit only, no PR/push/merge/publish/worktree/schedule changes.

Next: bounded Puzzle Box Rest test consumer, composing original pendingRest/remaining sources/draw and Key usage with private restoration binding; then remaining encounter/Mythos/condition consumers. Independent OtherWorld per-test ability and co-possession/transport remain before acquisition admission. Do not repeat completed Tome/Acquire/Spell/group/Norman/Nightmares/Statue or prior audits. Commit/time finalized in automation memory.
