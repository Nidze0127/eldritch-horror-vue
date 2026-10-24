# Complete Grotesque Statue implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in the current branch. Steps use checkbox syntax for tracking.

**Goal:** Complete both printed Statue abilities using live authoritative continuations.

**Architecture:** Extend existing private loss checkpoints with a discriminated prevention source; reuse physical Clue transfers. Add the on-gain hook at both existing deck acquisition paths, preserving transactional command behavior.

**Tech Stack:** installed TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0; cached pnpm10.28.0.

**Spec:** docs/superpowers/specs/2026-10-24-statue-ability-design.md

## Global constraints

No new packages/worktree/push/merge/publish/schedule changes. Engine stays pure, server canonical, owner-only decisions. Cthulhu3 Sea and held Artifact ambush/Item-discard applicability remain closed. Dirty index.ts and GameRoom.test.ts must be committed only as exact own already-applied patches with reverse checks; new current-run files may be committed whole.

## Review focus

1. Partial acquisition failures must roll back Puzzle Box as well as Clues (Task1).
2. A numerically positive but physically duplicated Clue must never pay (Task2).
3. Colleague Asset reactions must survive self Statue introduction and restoration (Task3).
4. Prevent full Horror before Strength dice, including losses above current Sanity (Task3).
5. Private usage must survive manual state cloning and reset only at round/setup boundaries (Task3/4).

### Task1: Acquisition and canonical descriptors

Files: packages/content/src/artifacts.ts; packages/engine/src/index.ts; new packages/engine/test/statue-ability.test.ts; packages/engine/test/rest-assets.test.ts.

- [x] RED: named deck gain grants Statue plus five physical Clues; unavailable search grants neither; partial exhausted supply grants only remaining; recycling uses injected shuffle; inconsistent holdings return failure without mutating input.
- [x] RED: Puzzle Box successful top draw grants the same five, failed/declined test grants none; corrupted supply cannot discard Box or advance Rest.
- [x] RED: duplicate physical Clue across pool/discard fails before any shuffle/draw; pure optional/top-deck inspection consumes no Clue/search RNG and grants nothing. Test the existing Puzzle Box offer seam without expanding the Research parser.
- [x] GREEN: add exact content descriptors, shared strict recognition, validateArtifactClues global conservation validation, and invoke gainCluesFromPool only on actual acquisition at both sites. Keep admission closed until Tasks2/3 complete. Preserve CommandResult error propagation rather than throwing from a partially applied continuation.
- [x] Run focused tests from packages/engine using ../../.superpowers/pnpm.cmd exec vitest run test/statue-ability.test.ts test/rest-assets.test.ts test/artifact-supply.test.ts.

### Task2: Physical prevention source

Files: packages/engine/src/mythos-prevention.ts; packages/engine/src/encounter-assets.ts; new packages/engine/src/statue.ts; packages/engine/src/index.ts.

- [x] RED: self-only exact unique Artifact source, one physical Clue, decline no payment, all uncapped Sanity prevented, Health unaffected, duplicate/unknown/absent Clue holdings rejected, source changes reject even decline, once-round use separate from usedArtifactActionIds.
- [x] GREEN: define explicit source union retaining existing Asset shape; implement shared source validation and payment validation used by both enumeration and binding. Keep payment inside cloned command; no client-authored amount. Add dedicated serializable usage state and all clone/reset sites.
- [x] Run focused statue, encounter-prevention, mythos-prevention and board-prevention suites; preserve existing Asset behavior.

### Task3: All supported live continuations

Files: index.ts; encounter-instructions.ts; encounter-assets.ts; new statue tests and existing relevant prevention tests.

- [x] RED: FromBad/Tide simultaneous Health+Sanity, post-loss Clues/seat order; standard Horror-before-Strength/lethal uncapped loss; encounter no-Asset damage_reaction; colleague Item ordering; JSON replay and restored decline; costs and Health-only exclusion; round reset through actual command.
- [x] GREEN: adapt mythos_damage_prevention, combat_damage_prevention and location_encounter_choice to union; trigger ordinary encounter insertion on Statue alone. Admit only exact supported Statue in acquisition and held applicability after both abilities work. Retain ambush and Item-discard boundaries.
- [x] Run all focused suites from package cwd and inspect pending continuation clone/restoration branches.

### Task4: Multiplayer, review and integration

Files: new apps/server/test/StatueAbility.test.ts; docs/architecture/statue-ability.md; own patches for dirty originals; this ledger.

- [x] Add real room two-peer private self/colleague reaction, foreign decision rejection and reconnect payment/loss-once assertions; run with permitted loopback if required.
- [x] One independent fresh-context final reviewer; reproduce substantial findings RED and repair GREEN.
- [x] Sequential cached-pnpm lint, typecheck, test, build, then default/Norman/Spell Playwright configs. No root Vitest. Record exact results; no overlapping Nuxt jobs.
- [x] Review own diff; generate exact applied patches from retained baselines, reverse --check (with --unidiff-zero if zero context), stage only own scope and commit. Update memory and next candidate Cthulhu3 Sea separately.

## Ledger

BASE9c3c370. Self-review: all spec requirements assigned above; self-approved. Existing index.ts (628-line diff) and GameRoom.test.ts dirty; .superpowers untracked. Baselines copied to .superpowers/statue-ability before source edits. Actual Statue scan viewed. Installed versions checked from node_modules. No source edits or task completion yet. Manual Windows ledger retains baseline; no helper cleanup that could remove evidence.

Initial execution: four acquisition tests observed RED4/4 (ARTIFACT_EFFECT_UNSUPPORTED as expected); engine typecheck passes. First runner command used the root-relative pnpm path from package cwd and failed to locate it; corrected to ../../.superpowers/pnpm.cmd. No implementation or admission changed. Independent clean-context reviewer review_statue_plan found two planning coverage gaps: strict global Clue conservation and pure preflight no-RNG assertion. Both requirements added above; a fifth duplicate-token regression added. This review covers the current design/RED deliverable only, not the final gameplay review gate. Iteration remains IN PROGRESS; no commit or full verification claim. Continue this exact plan before selecting new work.


Continuation execution2026-10-24: original baseline hashes verified unchanged; resumed same spec/plan with inline execution. Root TypeScript is7.0.2 but package-local engine TypeScript5.9.3; Vitest3.2.7 retained. Actual Statue scan viewed again. No new packages or worktree.

Task1: implementation and focused checks pass. Extended acquisition coverage to both named and Puzzle Box paths, unavailable/exhausted/recycled supply, global duplicate preflight, pure offer no RNG and late on-gain rollback. Fixture repair: deterministic shuffle/ID input and affected investigator setup were incomplete in initial RED fixtures; corrected before relying on their results. Rest-specific finalizer now returns CommandResult; beginSkillTest defers only Rest completion to the two callers that can propagate failure. No generic test API rewrite.

Task2/3: initial valid prevention RED9 failures (missing self offers) -> GREEN20 total; extended live suite exposed invalid initial physical/descriptor bypass RED2 -> repaired enumeration/validation. JSON owner-only payment/decline, colleague-first ordering, uncapped Horror before Strength, encounter without Assets, true once-round gate with an unspent second Clue, actual reset, health-only and simultaneous lethal Health, payment exclusion covered. Legacy Asset JSON discriminant RED1 -> compatible optional asset discriminant GREEN. Final self-review found optional encounter costs entered ordinary effects and supportedArtifact could admit a restored Statue as a Tome action: added two observed RED tests, retained private paidCost marker and restricted actual Tome sources -> GREEN33/33 Statue tests,151 focused. Package typecheck passed before latest boundary changes; full gates still pending.

Task4: real two-peer room tests2/2 pass after unchanged permitted loopback retry (sandbox fetch failed). Colleague decline -> private self offer -> foreign rejection -> JSON and actual owner reconnect -> accept/decline -> loss/payment exactly once and stale replay rejected. Private usage survives room and engine clones. Final independent gameplay review and sequential gates pending; no completion/commit claim yet.

Ruling: manual Windows execution ledger retained rather than skill shell helper scripts, to preserve exact dirty baseline/provenance. No task helper cleanup. Historical status docs retained; new statue-ability.md is the current implementation boundary. Existing Ruby test now uses still-unsupported Lightning Gun for its unsupported-acquisition assertion; all other old Artifact guards continue testing their existing physical-invalid substitutions.


Final independent fresh-context reviewer review_statue_ability: no actionable important findings; viewed actual card and own deltas, independently159/159 across six focused engine suites. No reviewer edits or additional reviewers. Author follow-up found absent zero-count target holding failed only after search shuffle; added exact RED1/34 (shuffle called1 instead of0), preflight now requires target holding before either deck acquisition -> GREEN pending. This is an acquisition invariant, not generic RNG hardening.

Final completion2026-10-24: last absent-holding preflight regression GREEN34/34. Resumed existing implementation/review without another audit or reviewer. Final root cached-pnpm sequence lint5/5, typecheck5/5, test8/8 (engine1923/content166/protocol22/server335), build5/5 all passed; this repeat reused matching Turbo cache, with prior fresh engine/server tests and forced build evidence retained in this directory. Current actual multiplayer rerun2/2, accept/decline with JSON and owner reconnect. Sequential Playwright default7/7, Norman2/2, Spell2/2 passed with permitted loopback. Initial sandbox browser chain stalled on local server detection; inspected exact process tree, terminated only that owned chain and retried unchanged with loopback. No product repair for environment failure.

Own final zero-context patches regenerated from retained baseline hashes B68E90786FB9035F02CA1703EFBE98946DF59231011D81F88345AA9444C8188F and52E5DDEB7F4A91FF2330820EB59F915709B8B72A40B89CD358B59AAEEA49137A. Both reverse --check --unidiff-zero pass. These patches are ALREADY APPLIED and depend on the previous uncommitted foundations; never apply twice. Original dirty index.ts/GameRoom.test.ts excluded from staging; clean/new iteration files staged normally. Staged diff --check passes. Full verification covers combined workspace, not a clean checkout without prerequisites. Logs .superpowers/statue-ability/final-*; earlier RED/review evidence retained. No packages, push/merge/publish/worktree/schedule change.

Next iteration: inspect actual Cthulhu3 Sea scan and canonical Research parser, then design the final Grotesque Statue reward section using the completed physical acquisition/prevention hooks. Coverage remains23/24 here; do not reopen completed Statue prerequisites or expand ambush/Artifact Item discard boundaries as a shortcut.