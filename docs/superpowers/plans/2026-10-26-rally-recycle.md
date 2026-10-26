# Rally Asset recycling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in current directory/branch.

**Goal:** Complete immediate Asset deck recycling for the live Rally caller.
**Architecture:** Reuse recycleEncounterAssets(GameState, EngineContext):boolean on working clones; preserve gainAllyAssetFromDeck signature and sole ADVANCE_MYTHOS caller.
**Tech Stack:** TypeScript, installed Vitest3.2.7, Nuxt4.5.2, Playwright1.63.0, Colyseus core0.18.14/testing0.18.5; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-26-rally-recycle-design.md

## Global Constraints
Preserve dirty/untracked foundations. Own exact already-applied patches only for dirty originals. No packages/worktree/push/merge/publication/schedule changes. Combined workspace certification.

## Review Focus
Pre-recycle must precede bottom-first selection; restored discard order cannot decide the Ally. Last-card gain must recycle before return. No-result must retain recycling and mandatory search shuffle. Bad recycle must not publish gain/Event completion. Private deck order must remain absent from both clients.

## Task 1: Engine caller RED to GREEN
Files: new packages/engine/test/rally-recycle.test.ts, dirty packages/engine/src/index.ts.
- [x] Write literal deterministic ADVANCE_MYTHOS cases for Review Focus, empty discard, missing RNG/retry and unchanged input; run package-cwd Vitest and observe semantic RED.
- [x] Clone before indexing, recycle before selection and after optional award using existing helper; return RANDOM_INPUT_REQUIRED on failed recycle. Keep existing search shuffle contract.
- [x] Run new tests plus rally-search and mythos-reckoning GREEN.

## Task 2: Room integration and certification
Files: new apps/server/test/RallyRecycle.test.ts, dirty GameRoom.test.ts registration, architecture note and this ledger.
- [x] Add real two-peer pre/post-recycle cases with JSON restore, unauthorized owner, conservation, private order and once-only completion.
- [x] Run rooms; one independent clean-context reviewer, reproduce significant findings RED to GREEN.
- [x] Sequential pnpm lint/typecheck/test/build, then serial default/Norman/Spell Playwright.
- [x] Capture exact own dirty-source deltas, reverse-check, inspect staged diff, scoped local commit and timestamped memory.

## Execution ledger
Preflight: memory/AGENTS/CODEX/status/diff/log and relevant docs read; 811587d prior iteration complete, no unfinished implementation. Installed versions inspected. Two dirty tracked originals and unrelated untracked files preserved; baselines copied before edits. Source/root cause traced against completed gainEncounterItem and publisher p5/p6/p10. Spec/plan self-reviewed/self-approved; executing-plans, systematic-debugging and TDD read. Pre-flight shared interface: both tasks use unchanged authoritative ADVANCE_MYTHOS; no conflict. User explicitly authorizes current branch and self-approval, overriding skill's interactive gates/worktree default.

Task1 complete: semantic RED7/8 (empty deck lifecycle absent, invalid/missing recycle accepted) -> GREEN75/75 across new8, prior search6 and Reckoning61. Minimal two calls to the existing recycle helper; search indices now derive from recycled working deck. No generic RNG changes.
Task2 complete: two real-peer cases passed after sandbox fetch-failed then identical permitted loopback retry. JSON restoration, wrong owner before RNG, physical conservation/private order and duplicate rejection verified. Sole independent clean-context reviewer /root/review_rally_recycle viewed yellow05/publisher PDF pp5/6/10, ran75/75 and reverse-checked both patches: no actionable findings/deferred minors. Ordinary search shuffle contract intentionally unchanged, a pre-existing boundary rather than a new correctness claim.
Final sequential root lint5/5(3cached),typecheck5/5(3cached),test8/8(5cached; fresh engine2360/server378, cached content166/protocol23),build5/5(4cached) passed. Strict serial permitted Playwright default7/7(31.7s),Norman2/2(15.7s),Spell2/2(18.6s) passed. No product changes after certification. Logs .superpowers/rally-recycle. No significant review fixes or plan deviations. finishing-a-development-branch uses existing scoped local commit authorization; no menu/merge/push/publication/schedule mutation required. Exact own already-applied dirty-source patches reverse-check, originals stay unstaged. Checks certify combined workspace.

Next candidate: author viewed actual mythos_green_10.webp Strange Sightings: ongoing investigators cannot perform Rest; Reckoning discards this card. Inspect live ongoing Mythos storage, icon/Reckoning dispatch, card discard/source binding and REST rejection/JSON/reconnect before designing the complete smallest ongoing lifecycle. Do not implement only a Rest flag without real card activation/disposal. Green02/07/09 viewed and need Rumor/Monster/Mythos Reckoning infrastructure; no support claimed. Do not repeat completed Rally, Silver Twilight/Banking/Eyes audits; yellow19 human ruling remains locally pending, no repeated question or global stall.
