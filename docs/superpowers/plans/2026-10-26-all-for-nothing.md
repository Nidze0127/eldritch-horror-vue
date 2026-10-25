# All For Nothing implementation plan

> REQUIRED SUB-SKILL: superpowers:executing-plans inline in current checkout, per user instruction.

**Goal:** Complete yellow12 Event with atomic group payment or physical Mystery return.
**Architecture:** New pure all-for-nothing.ts owns validation/checkpoint/decision/payment; index.ts adapts Event completion and clone/dispatch. Generic private choice UI and RESOLVE_DECISION remain.
**Tech Stack:** Installed TypeScript, Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2, Playwright1.63.0, cached pnpm10.28.0. No packages.
**Spec:** docs/superpowers/specs/2026-10-26-all-for-nothing-design.md

## Global constraints
Server authority; pure engine; hidden decks; current directory/branch; no worktree/push/merge/publish/schedule edits. Save only own exact patches for historical dirty files. Self-review/self-approval delegated by user.

## Review focus
Lead group authority versus owner-private choices; incomplete restored physical partition; missing checkpoint tags; Norman last-Sanity/once-round interaction; late RNG failure after tentative payment. Exercise each in tests and independent review.

## Task 1: Complete Event vertical slice
- [x] Add failing engine integration cases using ADVANCE_MYTHOS and RESOLVE_DECISION. Run package cwd Vitest; expected unsupported effect RED.
- [x] Implement pure all-for-nothing.ts with validated physical sources, atomic Lead choice, shared Norman ledger and permutation-safe Mystery return. Integrate typed content/protocol/engine/server routing and clone. Expected focused GREEN plus content/protocol validation.
- [x] Add real two-peer room cases for reconnect/private choices, group payment and Mystery return; expected 2 passing with permitted loopback.
- [x] One independent clean-context final reviewer; significant findings reproduce RED then fix GREEN, no second reviewer.
- [x] Sequential pnpm lint/typecheck/test/build and serial default/Norman/Spell Playwright. Expected all pass; document actual failures/retries.
- [x] Update status/docs/ledger, review own diff, save applied exact own patches and reverse --check; scoped local commit.

## Execution ledger
Spec and plan self-reviewed/self-approved. No unfinished iteration found. Preflight interfaces: engine checkpoint consumed by command clone/validation; decision enum consumed by server generic routing; typed content consumed by engine GameContent. Keep these synchronized. All checks certify combined dirty workspace, not a clean checkout missing historical applied patches. Baselines in .superpowers/all-for-nothing. No prior patches applied.

Task1 progress: initial engine RED28/31 (unknown effect falls through to old Omen branch), GREEN31/31 after implementation and corrected test projection export. Added conservation/recycling/shared Norman/late RNG regressions, GREEN38/38 plus18 related=56/56. Content6/6. First typecheck found missing optional Ancient One narrowing and nonexistent player.displayName; fixed using investigator identifier labels; subsequent5/5. Shared artifactCluesAreValid reused rather than duplicate partial physical validator. Runtime content validator initially missed yellow12 allowlist; corrected narrow catalog gate. Real room sandbox fetch-failed; identical permitted-loopback retry2/2, production decision shuffle context exercised. New separate room test file only registered via two own lines in historical dirty GameRoom.test.ts.
Ruling: generic choice panel actually supports multiselect only for explicit continuations, so extend that existing list for yellow12 and add separate three-peer Playwright fixture/config — necessary for group cost2; otherwise engine behavior would be unreachable. Original UI test failed before reaching choice due Norman starting Spell guard; clear test fixture's held Spells back to private deck and re-run proper UI RED/GREEN. No production Spell boundary changed.

Sole independent clean-context reviewer /root/review_all_for_nothing: no actionable findings, actual card visually checked, focused38/38 rerun. No deferred minors; temporary screenshot/console diagnostics removed. Browser root cause was test fixture retaining setup board_clue physical keys while replacing private pool/holdings; clear marker+keys together and return starting Spells to private deck. Corrected fixture reached actual decision; true UI RED1/1 proved missing checkboxes, restored explicit multiselect branch; final own config GREEN2/2 (17.9s), three actual browser peers and reload/private views.
Sequential baseline lint5/5 (0cached),typecheck5/5 (1cached),test8/8 (all fresh engine2346/content166/protocol23/server374),build5/5 (3cached) passed. Default Playwright discovered new isolated fixture spec because its testIgnore was not extended; expected fixture-only timeouts against ordinary server. Ruling: register new isolated spec in existing default testIgnore alongside Norman/Spell/Magic fixture specs; execute its dedicated config separately (already2/2). Re-run final sequence after config correction. This is harness registration, no game-rule change.

Next candidate (not yet designed/approved): actual yellow19 The World Shakes scan viewed, SHA256ac055b047b56002cb74f9b41c2d57737835e6ae2d0ddc1dd657b37e924c7fee5. Each investigator on Active Expedition space or adjacent loses2 Health and becomes Delayed; then search Expedition deck for each card corresponding to original Active Expedition, return them to box, shuffle deck. Inspect adjacency/Mark restrictions/prevention/defeat and source-backed Search/discard rules before design. expeditions.ts currently requires exact18-card conservation across deck/discard/draw and has no boxed zone, so do not merely remove3 cards or partially implement the Event. Live full Event must bind original site, affected seat order and post-loss continuation, establish boxed physical identities and new marker/shuffle lifecycle. Yellow18 A Dark Power scan also viewed; immediate each-Monster combat during Mythos needs a separate complete caller-aware combat prerequisite, not ordinary encounter phase relabeling. Do not repeat completed yellow12 or prior Eyes audit.


Task1: complete. Final certified sequence after harness registration: pnpm lint5/5 (all cached),typecheck5/5 (all cached),test8/8 (5cached;engine2346/server374 fresh;content166/protocol23 previous fresh certified inputs),build5/5 (3cached). Strict serial Playwright default7/7 (37.2s),Norman2/2 (16.0s),Spell2/2 (18.2s); own isolated All For Nothing2/2 (17.9s) already green after final product changes. No product changes after verification. One reviewer, no actionable findings/deferred minors. All own source patches reverse --check --unidiff-zero pass; staged/unstaged whitespace checks clean. Scoped local commit excludes historical originals and unrelated untracked files. No push/merge/publish/worktree/schedule edits. Finishing choice already authorized: keep current branch and local scoped commit. Logs .superpowers/all-for-nothing. Exact already-applied patches depend on historical dirty prerequisites; never reapply.
