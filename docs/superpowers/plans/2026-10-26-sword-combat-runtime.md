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

- [ ] Write canonical descriptor/identity tests plus live board and named-ambush tests expecting bonus dice and capped recovery; verify RED in package cwd, recording failing assertions.
- [ ] Add exact descriptor/helper; snapshot Sword presence/absence in board and generated ambush checkpoints. Pass +2/+5 only via Item channel. Reject forged or changed source/pool/context before reroll payment/RNG, including decline. Keep ordinary generic tests unchanged.
- [ ] Add damage-before-recovery for both paths, preserving physical return rollback, authored rewards and once-only checkpoint consumption. Run GREEN focused tests.
- [ ] Expand tests to every spec acceptance row: duplicate definition/copy zones, nonholder/dead holder, conditions/improvements, no Horror, surviving Monster, partial prior damage, lethal Horror, simultaneous lethal Health, two targets/ambushes, recovery cap, exact source tamper/JSON at each stage, prevention consumption, generic tests before/after combat, no ambush Monster mutation. Watch each newly exposed missing behavior RED before fixing; record fixture-only corrections separately.
- [ ] Run package-focused combat, board prevention, named ambush, Research/Location/OtherWorld, reroll and Artifact suites. Expected: all pass, no weakened unsupported guards.

### Task 2: Acquisition, applicability and live client proof

**Interfaces:** consumes Task 1 complete Sword behavior and existing supportedArtifact callers; produces end-to-end physical gain and public passive visibility. Task 1 cannot be shipped as a partial admitted whitelist.

- [ ] Write RED named search and Puzzle Box gain tests for deck/discard/recycle/unavailable; no on-gain resource change; exact conservation. Include action Tome no combat bonus and source revalidation. Keep Spell/OtherWorld Sword gates closed as specified.
- [ ] Integrate exact complete support in acquisition/encounter/Tome gates; run GREEN and the existing Artifact/Puzzle Box/Tome suites.
- [ ] Write actual two-peer RED test for Sword combat/recovery, foreign/stale intent, reconnect/JSON resume, public health/sanity and hidden source/cup/deck exclusion. Implement only missing integration; run GREEN with permitted loopback if required.
- [ ] Write browser RED for held passive and actual combat/recovery with no Sword action control; implement label and run GREEN with its own serial config.

### Task 3: Independent review, final verification and scoped completion

**Interfaces:** consumes full runtime diff and both task results; produces reviewed/verified scoped commit and memory entry.

- [ ] Update architecture/rules/status to actual executable support only; self-review entire diff and exact dirty-source delta patches.
- [ ] One fresh-context independent reviewer reads spec/plan/diff/source; reproduce substantive findings RED and fix GREEN. Ledger justified rulings/deferred minors; no second reviewer.
- [ ] Sequential .superpowers/pnpm.cmd lint, typecheck, test, build. Real room tests must run, not only cached results. Then strictly serial default/Norman/Spell/Sword Playwright configs. Expected: exit 0; diagnose failures before repair and distinguish sandbox failures from product failures.
- [ ] git diff --check, exact scoped staged review, reverse --check of every current patch; scoped commit only. Record combined-workspace limitation, complete memory with UTC time and choose next dependency. Never reapply the saved patches.

Runtime tasks remain unchecked at the design checkpoint. The next executor first rechecks predecessor status and current ledger/Git, then executes this blueprint rather than repeating the completed dependency audit or timing investigation.
