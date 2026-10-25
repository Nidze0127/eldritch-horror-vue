# Charter Flight implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current checkout/branch.

**Goal:** Complete Charter Flight live acquisition with private resumable movement.
**Architecture:** Extend paid Service queue with source-bound two-step movement. Pure engine owns movement; existing RESOLVE_DECISION drives UI.
**Tech Stack:** TypeScript; installed Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2; cached pnpm10.28.0. No dependencies.
**Spec:** docs/superpowers/specs/2026-10-25-charter-gain-design.md

## Global Constraints

Preserve historical dirty index.ts/GameRoom.test.ts foundations. Commit only exact own already-applied zero-context patches for those originals, reverse --check --unidiff-zero. No push/merge/publish/worktree/schedule change. Explicit UTF-8. General12 remains closed.

## Review Focus

- Stop must validate stale source/position/options just like movement.
- Second step must resume exactly once after JSON/reconnect.
- Travel tickets/once-round flags must not affect Charter.
- Later Service decisions must use new position and retain paid order.
- Refill/shuffle failure must roll back final step/discard/action.

### Task 1: engine and UI

Files: new charter-gain.ts/test; sanctuary-gain.ts; content assets.ts; protocol index.ts; engine index.ts own patch; encounter-item-rewards.ts; EncounterChoicePanel.vue.
Interface: CharterCheckpoint {originId,path,conditionIds,delayed}; exactCharter/charterOptions/charterResumeValid/advanceCharter/finishCharter. Typed charter_move decision and INVESTIGATOR_MOVED event.
- [x] Write public command regressions from spec, run package-cwd Vitest, observe RED from inert card.
- [x] Implement minimal descriptor/continuation/binding/UI Stop. Expected focused tests all GREEN.

### Task 2: real multiplayer

Files: new CharterGain.test.ts and own GameRoom.test.ts registration patch. Consumes Task1 continuation.
- [x] Two real-peer cases move/Stop with JSON restoration, owner reconnect, guest denial, position sync, stale replay. Expected2/2.

### Task 3: review and finish

- [x] One independent clean-context final review of full changes/spec/scan/tests. Material findings RED then fix.
- [x] Sequential pnpm lint/typecheck/test/build then default/Norman/Spell configs. Expected all exit0.
- [x] Update status/ledger; inspect diff; save/reverse-check own patches; scoped local commit.

Self-review: tasks consume matching continuation; all Review Focus cases belong to Task1/2. Self-approved under automation instruction.

## Execution ledger

BASE1f3fdf0. Historical dirty originals copied byte-for-byte to .superpowers/charter-gain before edits. No unfinished iteration. Pre-flight Task2 consumes Task1 continuation; no conflicts. User explicitly chooses inline current branch, overriding skill worktree/default approval flow. One complete-slice commit at end.

Task1 complete: initial engine RED16/16 (inert source), focused GREEN82/82 including18 Charter. Two stale-test failures traced to malformed synthetic activeTest missing dice; fixture corrected, no product repair. Existing content count regression RED1/8 after descriptor addition, expected inventory18 updated and exact descriptor assertion added. New dedicated browser fixture/journey added beyond initial plan to verify Stop and reload UI.
Task2 complete: real-room2/2 after sandbox fetch-failed -> identical permitted loopback retry. Both stages JSON, second-stage reconnect, guest denial both stages, public movement sync and stale replay. Lint5/5 fresh passed.

Final independent fresh-context reviewer: actual scan viewed,18/18 independently. One P2 finding: missing immediate depleted-deck recycle after Charter finish before next paused Service. Verified sibling callers have explicit guard; accepted as material. Four regression cases (move/Stop, valid shuffle/invalid rollback) RED4/22 reproduced. One fix pass adds Charter-only sibling recycling guard; no historical caller expansion. No other findings or deferred minors.

Final: fixed P2 immediate recycling — four mixed paused-Service regressions RED4/22 → GREEN22/22; focused suite86/86. Full post-fix sequential lint5/5,typecheck5/5,test8/8(engine2157/content166/protocol23/server354),build5/5 passed. Default Playwright7/7 passed; Norman/Spell/Charter sequence continues. Both exact own patch reverse checks pass.

Task3 complete: final sequential default7/7, Norman2/2, Spell2/2, Charter2/2 passed after post-fix full checks. No remaining findings/deferred minors. Verification logs .superpowers/charter-gain. Independent review actual scan/source and22 final own engine tests (reviewer ran18 before fix; four review regressions independently reproduced by author). Both own applied patches reverse --check --unidiff-zero pass; staged diff --check clean. Checks validate combined historical dirty workspace, not pristine checkout.

Integration: finishing-a-development-branch with existing explicit scoped-local-commit authorization on current branch. Only new/current clean files plus own exact applied source patches staged. No push/merge/publish/worktree/schedule changes. No unfinished approved tasks.

Next: inspect actual Agency Quarantine front and all Monster damage/defeat/physical-return callers before fresh self-approved design/plan for live purchase. Printed choose one space, each Monster there loses4 Health must cover normal/Epic, existing damage and current living-player toughness, physical return/set-aside and rollback. Do not whitelist General12; encounter-origin continuation remains separate after all seven purchase abilities.
