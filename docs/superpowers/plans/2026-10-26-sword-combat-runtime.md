# Complete Sword combat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Implement both printed Sword abilities for board combat and supported named ambushes, with physical acquisition and restored-source safety.

**Architecture:** Exact typed Artifact descriptor plus narrow source helper; Item bonus channel in both actual combat paths; private serialized ambush scope; recovery after simultaneous damage only for a surviving holder. Existing dice/recovery/Artifact lifecycle APIs remain authoritative.

**Tech Stack:** pure TypeScript engine, Zod content validation, existing Colyseus transport, Vue/Nuxt UI, Vitest/Mocha/Playwright; no new dependencies.

**Spec:** docs/superpowers/specs/2026-10-26-sword-combat-design.md

## Global Constraints

This is the next iteration's runtime blueprint: no task below has run or passed. Execute inline in current branch/directory, no worktree. Server owns outcomes; runtime-validate existing intents. Keep hidden scope/decks/cup server-side. Historical applied foundations stay outside commits; capture exact own already-applied patches for dirty originals and reverse --check. No ID-only admission, filtered random rewards, new packages, broad possession/Monster/awakening support, push, merge or publication. Sequential lint/typecheck/test/build and serial default/Norman/Spell/Sword browsers. Do not run root Vitest.

## Review Focus

Generated versus generic Will/Strength scope; final rerolled success accounting; exact source changes across prevention/restore; lethal simultaneous damage and rollback; acquisition versus independent applicability. Each is covered explicitly below; reviewer should additionally inspect all callsites beyond the named tests.

## File map and interfaces

- packages/content/src/artifacts.ts and content tests: exact combat_bonus_and_defeat_recovery effect.
- packages/engine/src/sword.ts (new): swordId, hasSwordDefinition, hasUniqueSword and serializable source snapshot; no RNG/framework dependencies.
- packages/engine/src/index.ts, board-combat.ts, encounter-instructions.ts and encounter-assets.ts: GameContent descriptor, source snapshot, Item arrays, board recovery, internal ambush scope/stages and pre-payment restored validation.
- packages/engine/test/sword-combat.test.ts (new): full matrix; reuse existing board prevention/Research fixtures without changing unsupported rules.
- apps/server/test/SwordCombat.test.ts (new), registration in GameRoom.test.ts: actual two-peer integration.
- apps/web/app/app.vue, tests/e2e/sword-combat.spec.ts and playwright.sword-combat.config.ts (new): accurate passive and authoritative live flow. Inspect existing browser test directory before creating these paths; retain its actual fixture/layout convention.
- docs/architecture/sword-combat.md and relevant rules/status docs: executable scope only after validation.

### Task 1: Both combat paths and exact physical source

**Interfaces:** consumes calculateDicePool itemBonuses, StandardCombatInput, recoverResource, namedAmbushStats, artifactPhysicalIds, existing queue/activeTest/board checkpoints. Produces complete descriptor/source helper and authoritative scoped bonus/recovery behavior. The descriptor must not become admitted before both paths pass.

- [x] Write canonical descriptor/identity tests plus live board and named-ambush tests expecting bonus dice and capped recovery; verify RED in package cwd, recording failing assertions.
- [x] Add exact descriptor/helper; snapshot Sword presence/absence in board and generated ambush checkpoints. Pass +2/+5 only via Item channel. Reject forged or changed source/pool/context before reroll payment/RNG, including decline. Keep ordinary generic tests unchanged.
- [x] Add damage-before-recovery for both paths, preserving physical return rollback, authored rewards and once-only checkpoint consumption. Run GREEN focused tests.
- [x] Expand tests to every spec acceptance row: duplicate definition/copy zones, nonholder/dead holder, conditions/improvements, no Horror, surviving Monster, partial prior damage, lethal Horror, simultaneous lethal Health, two targets/ambushes, recovery cap, exact source tamper/JSON at each stage, prevention consumption, generic tests before/after combat, no ambush Monster mutation. Watch each newly exposed missing behavior RED before fixing; record fixture-only corrections separately.
- [x] Run package-focused combat, board prevention, named ambush, Research/Location/OtherWorld, reroll and Artifact suites. Expected: all pass, no weakened unsupported guards.

### Task 2: Acquisition, applicability and live client proof

**Interfaces:** consumes Task 1 complete Sword behavior and existing supportedArtifact callers; produces end-to-end physical gain and public passive visibility. Task 1 cannot be shipped as a partial admitted whitelist.

- [x] Write RED named search and Puzzle Box gain tests for deck/discard/recycle/unavailable; no on-gain resource change; exact conservation. Include action Tome no combat bonus and source revalidation. Keep Spell/OtherWorld Sword gates closed as specified.
- [x] Integrate exact complete support in acquisition/encounter/Tome gates; run GREEN and the existing Artifact/Puzzle Box/Tome suites.
- [x] Write actual two-peer RED test for Sword combat/recovery, foreign/stale intent, reconnect/JSON resume, public health/sanity and hidden source/cup/deck exclusion. Implement only missing integration; run GREEN with permitted loopback if required.
- [x] Write browser RED for held passive and actual combat/recovery with no Sword action control; implement label and run GREEN with its own serial config.

### Task 3: Independent review, final verification and scoped completion

**Interfaces:** consumes full runtime diff and both task results; produces reviewed/verified scoped commit and memory entry.

- [x] Update architecture/rules/status to actual executable support only; self-review entire diff and exact dirty-source delta patches.
- [x] One fresh-context independent reviewer reads spec/plan/diff/source; reproduce substantive findings RED and fix GREEN. Ledger justified rulings/deferred minors; no second reviewer.
- [x] Sequential .superpowers/pnpm.cmd lint, typecheck, test, build. Real room tests must run, not only cached results. Then strictly serial default/Norman/Spell/Sword Playwright configs. Expected: exit 0; diagnose failures before repair and distinguish sandbox failures from product failures.
- [x] git diff --check, exact scoped staged review, reverse --check of every current patch; scoped commit only. Record combined-workspace limitation, complete memory with UTC time and choose next dependency. Never reapply the saved patches.

At the original design checkpoint runtime tasks were unchecked; checkmarks now reflect completed runtime/recovery evidence below. The next executor first rechecks predecessor status and current ledger/Git, then executes this blueprint rather than repeating the completed dependency audit or timing investigation.

## Execution ledger — runtime iteration 2026-10-26

Base e3ec225; predecessor 01a17822-1382-78a3-b7ab-18166c2b0246 idle/completed and memory finalized. Historical dirty index.ts/GameRoom.test.ts copied before editing; foreign .superpowers/two exec docs preserved. Installed Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0, @colyseus/testing0.18.5, cached pnpm10.28.0 inspected. Actual Sword front visually verified again, same audit hash. Existing spec/plan self-reviewed/self-approved; no redesign or repeated audit.

Pre-flight: Task1 exact source + both combat paths are prerequisites for Task2 admission. Task3 consumes combined delta; historical prerequisites remain excluded. Ruling: inline current directory/branch under explicit user authorization, no worktree. No destructive/external action.

Task1 initial RED5/5, red.log: missing descriptor and rejected held Sword. Added typed exact descriptor/helper, board Item contribution/source binding/recovery, private staged ambush scope and suspended-state binding, generated combat-only Item contribution and recovery. First board fixture expected seven Strength dice, but actual DeepOne modifier -1 means six; corrected test, not rules. Initial both-path GREEN5/5. Expanded source tamper, physical copy/definition, missing-Horror/defeat, final reroll, generic tests and restoration tests passed before acquisition admission. Separate acquisition RED3/3.

Systematic debugging: focused78 exposed two lethal-Horror regressions because new live-source validation preceded existing dead-investigator termination in the queue loop. Moved validation after termination and cleared dead scope; existing failures RED -> focused83/83 GREEN. No weakening of source validation on live resumes. Other fixture corrections: DeepOne toughness2 requires two successful rerolls; StarSpawn needs Strength improvement2 to defeat and rolls11 total; Rest recovers1. Board final Monster defeat retains existing host encounter-selection opportunity, not forced guest advance. These corrections follow actual canonical stats and existing handoff implementation, no product workaround.

Task2: exact complete Sword admitted to acquisition and unique physical Tome applicability; no new on-gain effect. Focused205/205 passed (Sword55, Mask63, PuzzleBox29, board21, Statue18, Ruby19). Real two-peer board+actual Research8 Sea ambush2/2 passed, including private scope, stale/foreign command, JSON/reconnect, ordinary resource sync and Ruby authored victory reward. Initial sandbox fetch failed; identical permitted loopback retry reached tests. Live board fixture began at version0, so version-1 was INVALID_COMMAND; seeded version4 to exercise actual STALE_STATE. Browser RED at missing Combat passive label, GREEN1/1 after sole UI label addition; actual fight3->4 Sanity, reload, no action button. All logs .superpowers/sword-combat-runtime.

Full engine initial2640/2641: old Item-possession parameter expected Sword unsupported. Removed only Sword from obsolete unsupported pair; Flute remains blocked and new legitimate Sword Item discard test covers support. Final verification/review pending below.

Implementation ruling: use a serialized private suspended-state binding in addition to explicit stages rather than persisting a duplicate full completed-test object; the existing ActiveTest plus bound dice/successes already owns that information. Binding is an internal consistency guard, not a client-provided token. Cost if wrong: an omitted field could permit an invalid restored continuation; source/profile and queue/test tamper cases and independent review cover this risk.


## Recovery and final review

The runtime executor 01a17834-6429-72c1-ac3c-f403bad254e7 and its independent reviewer 01a17841-10a7-7ab0-9c1d-9d4d38c70138 both stopped on the account usage limit before final review/verification/commit/memory. The immediate subsequent run also failed at startup. Recovery first confirmed no active predecessor, read their records and preserved all applied runtime work and historical foundations. No parallel iteration or repeated design audit. Superpowers executing-plans, systematic-debugging, test-driven-development and verification-before-completion govern recovery.

Final review: the interrupted incomplete reviewer was replaced by one fresh-context reviewer /root/review_sword_recovery, read-only, focused Sword59/59. One P2: missing entire encounter continuation could leave a live reroll. Deleting only pendingLocationEncounter is already rejected by physical Location conservation; to reproduce the actual orphan state, return the original card to its deck and clear currentLocationEncounterCardId while retaining the active Will/Strength test and decision. Both regression tests failed RED on accepted die-0 reroll (two Clues retain another reroll opportunity). Added required-continuation validation before command dispatch/payment/RNG. GREEN61/61. No second review pass.

Final: minor (deferred): hasSwordDefinition accepts extra effect keys alongside exact required literals; canonical content schema is strict. No gameplay literal mismatch is accepted; strict extra-key matching can be assessed separately.

Final: Ruling: reviewer declined to judge historical excluded foundations and clean-checkout reproduction — keep exact current deltas as already-applied patches against saved dirty originals; tests certify the combined workspace, not an isolated clean checkout — cost if wrong: unavailable prerequisites in a clean checkout.
Final: Ruling: reviewer declined root/server/browser execution evidence — recovery author runs and records all final commands serially below — cost if wrong: missed integration or Nuxt collision.
Final: Ruling: preserve original highest Item channel, post-damage defeat-before-recovery timing and existing post-combat selection handoff from the approved spec — cost if wrong: incorrect timing; source decision and explicit lethal/ordering tests cover the contract.

Late prior-executor fixture fix: four room tests changed completed dice after suspension, now rejected by checkpoint binding. Existing failing full-test log records4 failures; useFixedCombatDie injects actual initial deterministic rolls instead. Prior restored-room-green8/8 persisted, and fresh recovery full server399/399 confirms those fixtures and two real Sword room cases. No bypass of binding or rule changes.


Recovery final standard checks (strictly sequential, after P2 fix): lint5/5 (3 cached), typecheck5/5 (3 cached), test8/8 (5 cached; engine2646 and server399 fresh, content167/protocol23 cached), build5/5 (3 cached; web/server fresh), exit0. Initial sandbox server attempt failed localhost fetch; same command with permitted loopback passed. Final root test includes two actual Sword room cases and deterministic restored-room fixtures. No root Vitest. Installed versions rechecked: Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0, @colyseus/testing0.18.5. Logs .superpowers/sword-combat-runtime/recovery-final-*.

Browser diagnostic: initial default run4/7, three guest initial roster assertions timed out at5s (connecting/idle page), before any combat interaction. All configs remain serial; repeated identical default command with no timeout/config/product edits to determine transient startup behavior. Subsequent evidence below.

Next candidate after completion: audit complete Lightning Gun printed +6 combat Strength and action (holder and every Monster on its space lose1 Health), actual scan and every source/board-loss/prevention/physical-return caller. Do not partially admit the bonus alone. No design/runtime approval implied by this candidate. Keep local Flute/Wraith/green09/yellow19 questions and independent Sword Spell/OtherWorld gates closed.


Final browser evidence, strictly serial after final standard checks: repeated identical default7/7 (50.1s), Norman2/2 (25.0s), Spell2/2 (28.2s), Sword1/1 (21.6s), all exit0. Initial default transient5s guest connection failures recorded above; no config/timeouts/product modifications. No product edits after P2 GREEN. Author inspected full staged scope and clean whitespace check. Exact own source deltas regenerated from original saved dirty baselines; both ordinary git apply --reverse --check passed. A context-only blank marker at one patch hunk start was removed with matching line/count adjustment, preserving valid unified format and passing reverse check; no source changes or reapplication.

Task1: complete — initial RED5/5 plus malformed/source/ordering/restoration expansion; final engine2646/2646 including Sword61/61. Task2: complete — acquisition/applicability205 focused persisted, real two-peer Sword2/2 fresh in server399, browser Sword1/1 fresh. Task3: complete — single completed independent replacement review; P2 RED2/2 to GREEN61/61, minor deferred above, final serial checks/browser evidence and exact scope recorded. Executed inline; user already selected local scoped commit, no integration menu or worktree cleanup. Preserve .superpowers logs/baselines and foreign exec docs for automation recovery; never reapply historical/current saved patches.

Final: Ruling: preserve the approved private serialized binding rather than duplicate completed-test state — the existing ActiveTest owns final rolls; binding checks suspended inputs and source — cost if wrong: an omitted binding field could permit an invalid restored continuation; explicit tamper/source/missing-continuation regressions and independent review cover this risk.

Only20 scoped files staged; historical dirty packages/engine/src/index.ts and apps/server/test/GameRoom.test.ts themselves excluded, represented solely by their current already-applied delta patches. Baselines SHA256 CD9D2A44E7AA16EE6D6002464BA904F10CE1E19410C713983F7FADB269A5EC59 and 1D1D2D40F8776178D5BFEB2BA487F2099CA6777D0E4A3CA3147870E8C350F3D9 match prior memory. Checks certify combined dirty workspace. No dependency additions, schedule changes, PR, push, merge, publish or worktree.
