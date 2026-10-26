# Gate Box Runtime Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task inline in the current directory/branch. No worktree or implementer subagents. One fresh-context reviewer at the end.

**Goal:** Execute both Gate Box abilities and conserved acquisition.

**Architecture:** Strict canonical passive descriptor plus private command-boundary source snapshot. Shared encounter tests use live Other World applicability; bound Gate closure atomically gains one physical Clue through existing helpers.

**Tech Stack:** Pure TypeScript; installed Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0, Colyseus/testing 0.18.5; cached pnpm 10.28.0.

**Spec:** docs/superpowers/specs/2026-10-26-gate-box-runtime-design.md

## Global Constraints

- Server owns state and decisions. Engine stays pure TypeScript.
- No packages, new network intents, worktree, publication, push, merge, schedule changes or unrelated rule expansion.
- Preserve historical dirty foundations outside commits; store only exact own already-applied patches and verify reverse --check.
- Every game effect needs observed RED then GREEN. No runtime/card admission before both printed effects pass.
- Use .superpowers/pnpm.cmd with its directory in PATH. Run package-cwd Vitest via Turbo, never a full root Vitest scan. Nuxt browser configs run serially.

## Review Focus

1. Source absence at entry must prevent later insertion, including a restored missing binding (Task 1).
2. Trusted Item discard must permit later tests without retaining the aura or closure reward (Task 1).
3. Active reroll keeps the original pool; a later branch recalculates it (Task 1).
4. A failed Clue/Gate shuffle or later queue effect must undo closure/reward and checkpointed RNG (Task 1).
5. Acquisition support must not authorize Gate Box as a Tome/Ruby action source or a generic test bonus (Task 1).

## Task 1: Complete passive, acquisition and multiplayer slice

**Files:**
- Create packages/engine/src/gate-box.ts and packages/engine/test/gate-box.test.ts.
- Modify packages/content/src/artifacts.ts and its existing artifact content tests.
- Modify packages/engine/src/index.ts (including boardCombatAssetsSupported for standalone combat), encounter-assets.ts and spell-test-assets.ts. Standalone combat shares supportsEncounterArtifacts; there is no separate combat Artifact applicability module.
- Modify apps/server/test/GameRoom.test.ts only through a captured own delta on its dirty baseline.
- Create docs/architecture/gate-box.md only after runtime passes; update authoritative Artifact status/count locations found by rg rather than editing old historical audit claims.

**Interfaces:**
- `gateBoxId = "artifact_gate_box"`.
- `hasGateBoxDefinition(content: GameContent): boolean`: exact canonical traits and single strict `{ type: "other_world_aura_and_closure_clue", dice: 1, clues: 1 }` descriptor, including exact keys for untyped callers.
- `hasUniqueGateBox(state: GameState, player: EnginePlayer, content: GameContent): boolean`: living current holder, strict definition, complete conserved Artifact supply and one physical copy.
- `gateBoxSnapshot(state: GameState, content: GameContent): string`: explicit versioned tuple described by spec; no general state hashing.
- `gateBoxBindingIsValid(state: GameState, content: GameContent): boolean`: command-boundary comparison; missing-binding migration rule in spec.
- `otherWorldGateBoxBonus(state: GameState, player: EnginePlayer, content: GameContent): number`: 1 only for actual pending Other World and eligible same-space holder, else 0.
- `sealGateBoxResult(result: CommandResult, content: GameContent): CommandResult`: only successful, already-validated outer results; reseal surviving pending Other World. Must never repair input before validation.
- Pending private `gateBoxBinding?: string`; existing public projection omits pendingLocationEncounter.
- Reuse validateArtifactClues/gainCluesFromPool and withOtherWorldRandomTransaction; no new reward continuation.

- [ ] Snapshot dirty baselines into this plan's .superpowers workspace; read TDD/systematic-debugging and existing Other World tests. Begin with real resolveOtherWorldEncounter behavior, not isolated helper-only tests.
- [ ] Add failing holder and colleague cases: base one-die test rolls two dice; later branch likewise; remote/dead/eliminated holder rolls one. Holder closure adds one physical held Clue; colleague closure does not. Run from packages/engine with `../../.superpowers/pnpm.cmd exec vitest run test/gate-box.test.ts`; record actual RED.
- [ ] Add strict descriptor/type/schema and gate-box.ts helpers, private pending binding, external prevalidation and successful outer sealing. Integrate shared test bonus, recursive closure preflight and atomic physical reward. Preserve existing Gate binding and private clone/projection behavior. Add exact card to relevant applicability gates and six acquisition/test callers only after both effects execute. No generic test bonus or new intent.
- [ ] Run focused GREEN. Add independent-scope regression cases for Location/Research/standalone board and ambush Combat/Spell/Action; reject Gate Box action source.
- [ ] Add source substitution, duplicate catalog/copies, malformed effect/extra keys, inserted absent source, moved holder, missing binding and JSON-decline cases. Assert error before rollDie/token/shuffle calls and byte-identical input. Confirm old minimal catalogs without Gate Box retain existing behavior; production-catalog legacy pending state without binding fails closed.
- [ ] Add legitimate discard_item_possession choice followed by a new test and closure; prove no stale die/reward and successful JSON restoration after trusted discard. Add original rolled-pool reroll, new branch recalculation, exhausted valid Clues, recycled discard, invalid token/shuffle and failure after closure rollback. Verify original Gate and physical inventory exactly once and private binding omission in projectStateForPlayer.
- [ ] Add named/Puzzle Box gain conservation and no on-gain effect. Run focused existing Other World, Artifact lifecycle, Pallid Mask, Sword/Lightning, Spell and encounter suites from package cwd.
- [ ] Add two real GameRoom clients: colleague aura/owner-only reroll and holder reward/reconnect; verify public dice/Clues and no private binding/deck leakage. Observe RED where possible before room coverage implementation; use permitted identical loopback retry if sandbox alone blocks connections.
- [ ] Update status docs only to observed behavior. Capture exact already-applied own index/GameRoomTest patches against initial dirty bytes; originals excluded. Verify reverse --check; never reapply.
- [ ] Sole fresh-context reviewer checks actual scan, diff, tests and admission boundaries. Material findings need failing tests and fixes. No parallel tests/builds from reviewer.
- [ ] Sequential `.superpowers/pnpm.cmd lint`, `typecheck`, `test`, `build`; then `exec playwright test`, `exec playwright test --config playwright.norman-action.config.ts`, `exec playwright test --config playwright.spell-casting.config.ts`. Record actual output/counts and failures, inspect diff, scoped commit, final memory. Checks certify combined dirty workspace.

## Self-review and preparation journal

Self-reviewed and self-approved: every spec requirement maps to Task 1; helper names/types agree; all five Review Focus classes have explicit tests. One indivisible runtime task avoids publishing a dormant aura helper or an ID-only exception. Implementation remains unchecked until actual RED/GREEN, reviewer and full checks.

2026-10-26 preparation: predecessor 01a17977-ad77-7383-9d57-c203b9e351b1 completed/idle with 7742d7d and finalized memory 18:37:33Z. Read using-superpowers, brainstorming, writing-plans, executing-plans, verification-before-completion, AGENTS/CODEX, completed audit/ledger and relevant source. Re-viewed actual Gate Box scan. Installed versions checked. Historical dirty index/GameRoomTest/lightning dependency hashes match previous memory; no product edits.

Ruling: command-boundary snapshots, rather than comparing a frozen snapshot inside every queue step, permit legitimate Item discard while detecting external substitutions. This is an explicit runtime design decision, not an already implemented feature. Cost if wrong: stale applicability or rejected legitimate saves; acceptance tests above are mandatory. Legacy pending states in production catalogs need a new binding and are deliberately rejected rather than silently migrated.

Preparation deliverable: concrete design and executable plan, distinct from the completed dependency audit. Runtime remains unsupported. This journal must clearly preserve unfinished Task 1 for continuation; do not claim implementation or manufacture RED/GREEN for documentation.

Sole fresh-context reviewer /root/review_gate_box_design re-viewed the actual scan and current source: no important findings. Minor file-map correction applied: standalone board combat uses index.ts boardCombatAssetsSupported plus shared supportsEncounterArtifacts. Reviewer ran no tests/builds and changed no files. Runtime Task 1 remains unexecuted; this preparation commit must not be represented as completed gameplay implementation.

Preparation verification: sequential lint 5/5, typecheck 5/5, test 8/8, build 5/5, all Turbo cache hits on unchanged product. These are baseline checks, not Gate Box acceptance. Fresh actual Other World Colyseus regression 1/1 (original Gate/private restore/owner-only decisions). Serial fresh Playwright default 7/7 (30.2s), Norman 2/2 (17.3s), Spell 2/2 (20.9s). Initial sandbox default launch stalled with a stale generated Nuxt lock naming dead PID 143432 from the previous run; stopped only this run's session, verified PID absent through permitted process inspection, removed only that generated lock, and identical permitted default run passed. No test/config/timeout/product changes. Logs: .superpowers/gate-box-runtime-preparation.

Three historical dirty hashes remain byte-identical (index 0AAD8745C08901F87EB94633D7AFB2830763758ABB281EE4737FCAF1BEC0155B; GameRoomTest 91DB449ED4C8C6BA54E70ED6D7E831D19E44413F9247381144AD1A29D545C796; lightning dependencies 5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57). Only these two new design/plan files enter the preparation commit. No own runtime patch and no historical patch reapplication. No push/merge/publish/schedule changes. Task 1 is still unfinished and must be resumed directly from behavioral RED, without repeating this design or the dependency audit. No external user answer is pending.
