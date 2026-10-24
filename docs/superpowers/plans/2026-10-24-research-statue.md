# Cthulhu 3 Sea Statue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** Support the final Cthulhu Research section using complete Statue abilities.
**Architecture:** Extend the existing exact Artifact parser; reuse named gain, dynamic preflight and Deep One continuation without index changes.
**Tech Stack:** TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-research-statue-design.md

## Global Constraints
Server authority, no packages, no push/merge/publish/worktree/schedule change. Dirty foundations excluded; exact applied patches only. Tests cover combined workspace.

## Review Focus
- Printed success never collects original marker.
- Unavailable reward never triggers five-Clue gain.
- Corrupt nested reward rejected before dice and restored reroll.
- Lethal failure stops before ambush RNG.
- Restored failure never repeats loss/search or changes physical Monsters.

### Task1: Complete engine section
Files: src/encounter-instructions.ts; new test/research-statue.test.ts; existing research-ruby.test.ts and cthulhu-research.test.ts (engine package).
- [x] Write RED tests for exact binding/label, available/unavailable/exhausted rewards, failure/defeat/JSON, owner reroll, catalog/descriptor/supply/Clue corruption, restored preflight and atomic missing acquisition RNG.
- [x] Run focused new tests and observe missing-parser rejection.
- [x] Add exact Statue union/parser/label only; update historical parser rejection and24/24 coverage, exclude this special section from generic one-Clue tests.
- [x] Run focused Research/Statue suites, preserve unsupported Artifact and held ambush tests.

### Task2: Live integration and finish
Files: new apps/server/test/ResearchStatue.test.ts; exact dirty GameRoom.test.ts registration patch; docs/architecture/research-statue.md; this ledger.
- [x] Two-peer real commands verify pass/fail, private owner choice, JSON and reconnect, physical reward/loss-once/marker conservation.
- [x] One clean-context final reviewer; reproduce significant findings RED and fix.
- [x] Sequential pnpm lint,typecheck,test,build; then default/Norman/Spell Playwright.
- [x] Diff review, own applied registration patch reverse-check, scoped commit, memory and next candidate.

## Ledger
BASE1be3bde. No unfinished plan remains. Self-review/spec coverage complete; plan self-approved. Actual Research scan read. Existing index.ts/GameRoom.test.ts dirty and .superpowers untracked preserved. Baseline copy in .superpowers/research-statue. Ruling: retain manual Windows ledger/baselines for exact patch provenance rather than skill helper cleanup; deleting these would lose evidence. No implementation yet.

Task1 RED12/12 expected missing parser -> GREEN90/90. Three initial GREEN failures traced to invalid new fixtures: omitted physical tokens, reset deterministic decision IDs and absent nearest-City route; repaired fixture only. Extended success-reroll and held-Artifact boundary coverage ->114/114 focused (14 new). No index.ts change; parser/label only.
Task2 real two-peer room2/2 including private ownership, JSON and actual reconnect pass; initial sandbox fetch failure, identical permitted loopback retry passed. Fresh final reviewer and root gates pending.

Independent final reviewer review_research_statue: no actionable findings; actual03.webp viewed; independently103/103 across five focused suites and diff check clean. No re-review or fixes needed. Initial full root sequence lint5/5,typecheck5/5 passed; test sandbox failure is localhost MatchMakeError fetch failed, permitted unchanged test retry/build/Playwright in progress. Exact zero-context own GameRoom registration patch generated and reverse --check --unidiff-zero passed; index.ts SHA2567236BEB156D761C2F9910213C41E6D8DF4CFDA175A038F86F24D70D5021952C1 unchanged from pre-run baseline. GameRoom baseline SHA2564051E9329122AEA2B03C3D5D9C8CC5EB555B1A05D0C0A7472788189D54A7EFA5 retained.

Root final gates: lint5/5,typecheck5/5; test8/8 after permitted loopback (engine1937/content166/protocol22/server337); build5/5 (3cached). Fresh engine/content tests retained in initial sandbox run; permitted test retry reused6matching caches and ran server337. Default Playwright7/7 passed. Author initially supplied nonexistent shorthand playwright.norman.config.ts; runner exited before starting any browser/server. Corrected to discovered actual playwright.norman-action.config.ts and playwright.spell-casting.config.ts; remaining sequential runs in progress. No product changes.

Final: default7/7, Norman2/2, Spell2/2 sequential Playwright pass. All required gates complete, fresh-context reviewer clean. Own staged diff reviewed and --check clean; zero-context registration patch reverse-check passes. ALREADY APPLIED, dependent on previous dirty GameRoom foundation; never apply twice. Shared index.ts unchanged; both original dirty files remain excluded from commit. Checks validate combined workspace, not clean checkout missing prerequisite patches. Finishing skill applied with already-authorized local scoped commit and keep-current-branch integration; no menu needed under explicit automation instruction.

Next candidate (not approved design): complete held-Artifact applicability during named Deep One ambush, beginning with actual Horror/loss continuation and Statue self-prevention rules; investigate whether Ruby can be admitted independently without bypassing Statue reactions. Preserve fail-closed unsupported possessions; no further Cthulhu parser work or repeated Statue acquisition audit. No packages, worktree, push, merge, publish or schedule changes.
