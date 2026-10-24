# Grotesque Statue dependency audit execution plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in the current directory and branch.

**Goal:** Finish a source-backed audit of the last Cthulhu section's Artifact prerequisite without claiming partial printed effects are supported.

**Architecture:** Documentation-only investigation of existing acquisition, physical Clues, damage reactions and server continuations. No runtime changes or new primitives.

**Tech Stack:** Installed engine TypeScript 5.9.3, Vitest 3.2.7; server colyseus 0.18.5, schema 5.0.32, SDK 0.18.2; Nuxt 4.5.2, Vue 3.5.42, Playwright 1.63.0; cached pnpm 10.28.0. No dependencies added.

**Spec:** `docs/superpowers/specs/2026-10-24-statue-dependency-audit-design.md`.

## Global constraints

- Current directory/branch; no worktree, push, merge, publication or schedule change.
- Preserve dirty index.ts and GameRoom.test.ts and untracked .superpowers foundations.
- No ID whitelist, unused primitive, broad possession-guard expansion or readiness promotion.
- Existing tests describe the combined dirty workspace, not a clean checkout without prior applied patches.

## Review focus

1. Both named search and Puzzle Box draw must appear in the acquisition contract.
2. Ordinary losses and Sanity payments must not be conflated.
3. A reaction must resume its original caller exactly once after JSON restoration.
4. Existing combat/possession guards must not be described as implemented prevention.
5. Proposed continuation architecture must be labelled as proposed, not current behavior.

## Task 1: Evidence and dependency contract

- [x] Inspect memory/status/diff/recent commits and relevant docs; record versions.
- [x] Read the actual Statue crop; trace both gain sites, every supportedArtifact caller, Clue pool gain and ordinary damage callers.
- [x] Write `docs/architecture/statue-dependencies.md` with evidence, next concrete slice and tests.

Expected: every current-behavior statement has a source function or existing test; no claim that Statue is implemented.

## Task 2: Review, verification and scoped commit

- [x] One independent reviewer with no conversation history checks the new documents against current code and scan.
- [x] Correct material documentation findings; runtime fixes, if discovered, require a separately scoped RED/GREEN change.
- [x] Sequential pnpm lint, typecheck, test, build; real multiplayer and default/Norman/Spell Playwright configurations sequentially.
- [x] Review diff and verify hashes of pre-existing dirty source; finish with a scoped commit of only these three new documents and update automation memory.

Expected: truthful verification ledger and scoped local commit; no source or schedule mutation.

## Self-review, approval and execution ledger

Self-reviewed and self-approved under delegated user authority. Executing inline. Pre-flight: no shared interfaces because no production interfaces change.

- Ruling: make this a documentation-only dependency-audit iteration. Inspection found that an encounter-only reaction would omit reachable Mythos ordinary losses; enabling Statue on that basis would be incomplete. Cost: no new playable section in this iteration; the next implementation still has to execute the contract.
- RED/GREEN is not applicable to documentation-only work. No gameplay implementation or regression fix is claimed.
- Initial HEAD: 8467c60. Only pre-existing tracked modifications: packages/engine/src/index.ts and apps/server/test/GameRoom.test.ts. Existing applied patch files must not be applied again.
- Task 1 complete: actual crop/hash, both gain sites, all six support callers, all ten direct damage callers, explicit payments, existing Clue/reaction mechanisms and server private-state mapping inspected. Relevant rules: base-game-assets.md; no framework API changed.
- Independent reviewer `/root/review_statue_audit` received no conversation history, read actual crop/code and found one documentation correction: the ordinary combat caller is `resolveCombatEncounter`, and its possession guard covers Assets only, not Artifacts. Corrected both the source matrix and the acquisition boundary implications. No runtime issue was introduced or fixed; documentation corrections do not require an artificial failing gameplay test.
- Verification: lint5/5 and typecheck5/5 pass. First root test failed in sandbox with212 MatchMakeError fetch-failed cases. Systematic diagnosis: actual HTTP matchmaking calls were blocked by loopback permissions, with no code edits; retry with permitted loopback passed8/8 tasks (engine1736, content166, protocol22, server316). Server results are fresh; other package tests reused current Turbo caches. Build5/5 passed. Default Playwright7/7 passed. Logs remain local under .superpowers/statue-dependency-audit/.
- Final sequential browser results: default7/7, Norman2/2, Spell2/2, each completed before starting the next Nuxt configuration. Full316 server cases include actual multiplayer room tests. No test or product source changed. git diff --check passes; SHA256 comparisons confirm both pre-existing dirty source files are unchanged by this iteration.
- Task 2 complete: independent documentation correction incorporated; no deferred reviewer findings. Integration uses the user's already-authorized scoped local commit, keeping the current directory/branch. No worktree cleanup is needed; local logs remain untracked for audit, and unrelated foundations stay outside the commit.
- Next iteration: design and implement a live caller-safe ordinary-loss checkpoint for From Bad to Worse using existing Whiskey/Bandages, with RED/GREEN, physical source checks, private colleague decisions, simultaneous damage, exact post-loss Clue discard/order and JSON restoration. Verify actual relevant scans before design. Do not enable Statue, add an unused primitive, expand generic possession/awakening guards or repeat completed Ruby work.
