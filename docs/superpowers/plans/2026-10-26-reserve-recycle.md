# Reserve refill recycling implementation plan

> Required execution: superpowers:executing-plans inline in current directory/branch.

**Goal:** Correct immediate physical Asset recycling for all existing four-card Reserve refill callers.
**Architecture:** Shared engine-only refill uses existing recycleEncounterAssets; callers reject a failed refill inside their existing cloned command transaction.
**Tech Stack:** TypeScript, Vitest3.2.7, Colyseus core0.18.14/testing0.18.5, Nuxt4.5.2, Playwright1.63.0, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-26-reserve-recycle-design.md

## Constraints and review focus
No packages or new card support; historical dirty sources stay outside commits with exact already-applied own patches. Check empty deck with full Reserve, partial exhaustion, pending Service cards outside holdings, replacement investigator flow, and no on-gain execution during refill. Encounter Item's one-card replacement remains unchanged.

## Tasks
- [x] Add live command failing tests in packages/engine/test/reserve-recycle.test.ts for purchase pre/post empty deck, crossing deck/discard, buy-nothing discard, missing/invalid RNG rollback, JSON/owner/once-only, conservation and Service completion final draw. Observe RED.
- [x] Create packages/engine/src/reserve.ts exporting refillAssetReserve(state, context?): boolean; return failure when recycling needs missing/invalid randomness. Reuse existing recycleEncounterAssets before refill and after every draw. Replace index.ts refillReserve and sanctuary-gain.ts refill, checking every result. Run focused tests GREEN.
- [x] Add real-peer test in apps/server/test/ReserveRecycle.test.ts and registration in pre-dirty GameRoom.test.ts: restored purchase, owner denial, synchronized four-card Reserve, hidden recycled deck, conservation and duplicate denial. Observe RED before engine correction if practical, then GREEN.
- [x] One independent clean-context final reviewer; material findings RED/GREEN. Sequential lint/typecheck/test/build and serial default/Norman/Spell Playwright. Update status, inspect exact scope, generate and reverse-check applied dirty-file patches, scoped commit and memory.

## Execution ledger
Preflight: AGENTS/CODEX/memory/status/diff/log and prior completed journals read. Prior workers idle. Versions confirmed installed, actual green15 inspected. No unfinished implementation. Baselines saved .superpowers/reserve-recycle. Self-review found every spec requirement covered; spec and plan self-approved.

Ruling: complete the independently useful live Reserve recycling prerequisite before green15 — audit found two existing refill implementations violate immediate empty-deck recycling; implementing the card now would depend on inconsistent physical refill semantics. Cost: no new Mythos card this iteration; green15 remains closed. No isolated Reserve prohibition or content whitelist added.

Task1/2: initial RED6/8 -> GREEN72/72; added Service final-draw case independently reproduced RED against original sanctuary module (first reproduction command had Windows path error, corrected), then GREEN126/126 including replacement. Test fixture canonical IDs corrected before certification. Main fixture updates reflect immediate recycle, not product repair. Room sandbox fetch-failed; permitted retry exposed real missing server shuffle context for purchase. Added actual server context route -> room2/2 GREEN. Public Reserve uses existing comma serialization; corrected test assumption from array/JSON.

Final review: sole clean-context reviewer /root/review_reserve_recycle no Critical/Important/Minor, independently126/126 and both reverse checks. Declined historical foundations and new card support are covered by scope and the above ruling; no new unresolved rule decision. First full suite exposed2 Charter fixture assertions expecting the old discarded card to stay in private deck; under corrected initial refill it is already in Reserve. Updated assertions to require that exact physical transfer; no code change.

Final certification 2026-10-26T04:24:20Z: sequential lint5/5(3cached),typecheck5/5(3cached),test8/8(5cached;engine2389/server383 fresh,content167/protocol23 cached),build5/5(4cached). Strict serial permitted Playwright default7/7(37.7s),Norman2/2(17.2s),Spell2/2(19.5s). No runtime changes after these checks. Logs .superpowers/reserve-recycle. Both own exact already-applied patch reverse checks pass; stored patch outer blank context trimmed with adjusted hunk counts, no source change. Staged whitespace clean. Only12 own files staged; two pre-dirty originals and unrelated .superpowers/two untracked exec docs excluded. Full checks certify combined workspace, not clean checkout without historical prerequisites.

Finishing-a-development-branch: standing choice is retain current branch with local scoped commit, no push/merge/publication/worktree/package/schedule changes. All tasks complete, no deferred minors. Next: full green15 lifecycle (entry discard/prohibit EVERY placement/Reckoning self-discard then top4), using this completed recycling prerequisite and existing public ongoing/discard arrays. Inspect choice/order among multiple Ongoing sources before design; no disconnected Acquire Assets flag. Setup placement occurs before any Ongoing; runtime placements are shared refill and encounter Item single-card replacement. Existing broader Acquire Assets/Service refill timing is preserved, not certified as redesigned.
