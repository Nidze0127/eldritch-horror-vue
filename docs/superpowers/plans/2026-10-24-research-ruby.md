# Cthulhu 8 Sea Ruby Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline.

**Goal:** Complete Cthulhu 8 Sea with its named Ruby reward.
**Architecture:** Existing bound instruction queue, pure recursive preflight and conserved named Artifact search.
**Tech Stack:** TypeScript, Vitest3.2.7, Colyseus0.18.5, pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-research-ruby-design.md

## Global Constraints
No packages, push, merge, publish or schedule changes. Preserve dirty foundations as exact already-applied patches only.

## Review Focus
Restored Will/Strength must not repeat Clue/loss; missing reward must reject before RNG; unavailable Ruby still shuffles; defeat never grants Ruby; Monster supply stays unchanged.

## Task 1: engine
- [x] Add research-ruby.test.ts covering parser/label, win/failure, held elsewhere, preflight invalid catalog/inventory/descriptor, restored owner-only Will/Strength, lethal loss, RNG rollback and held-Artifact guard. Observe RED.
- [x] Admit exact Ruby in encounter-instructions.ts, label it correctly; add Artifact validation through validateNamedArtifactGain in recursive validateEncounterDynamicInstructions in index.ts. Adjust cthulhu-research.test.ts coverage to23 and delegate card8 Sea to focused tests. Observe GREEN.

## Task 2: multiplayer and verification
- [x] New ResearchRuby.test.ts registers two real-client cases with serialized Will/Strength, ownership rejection, no repeated loss, hidden supply and win/failure. Register in dirty GameRoom.test.ts.
- [x] One clean-context independent reviewer; RED/GREEN material fixes if any.
- [x] Sequential lint/typecheck/test/build and default/Norman/Spell Playwright, diff inspection, docs, reverse-check exact own source patches, scoped commit and memory.

## Approval and ledger
Self-review complete: every spec contract has a test destination; existing signatures reused. Self-approved under automation authority. Using writing-plans and executing-plans inline; no worktree. Initial Git e8805f9, dirty index.ts/GameRoom.test.ts and untracked .superpowers preserved. No unfinished tracked journal found; previous search/Ruby work completed.

- Engine RED11/11 confirmed ENCOUNTER_UNSUPPORTED from exact parser rejection. GREEN83/83 focused. Fixture corrections: successful Will still offers Clue rerolls, so explicitly decline each decision; add reachable City for defeat. No product workaround. Rollback case now reaches actual search by spending gained Clue at restored Will, rather than failing due missing test IDs.
- Real-room sandbox could not fetch loopback; escalated dedicated tests. First real run1/2: Akachi Strength2 cannot defeat toughness2 after modifier-1. Corrected fixture to Trish Strength3;2/2 pass. Restoration, owner-only decisions, physical clue/Monster conservation and hidden supply checked.
- Ruling: add generic recursive named Artifact validation rather than Ruby-only check, because existing named T'tka rewards share the same physical supply invariant. Existing optional pure preflight remains harmlessly redundant. No new supportedArtifact IDs.

- Independent fresh-context reviewer: no actionable findings, actual crop reverified,44/44 focused tests and both reverse patch checks pass. No review fixes needed.
- Final lint initially exposed optional ownerId typing and an empty-array test inference; added explicit missing-owner failure and string[] annotation. Source patch regenerated/rechecked after guard. These are type corrections; runtime focused44/44 passed independently.

- Final sequential lint5/5, typecheck5/5, test8/8 (engine1736/content166/protocol22/server316), build5/5 pass. Default Playwright7/7, Norman2/2 pass; Spell2/2 passed in the subsequent dedicated run. Full checks cover current dirty working foundations, not a clean checkout. No new package or protocol command.
- Patch artifact uses valid two-line context for index so no blank context marker whitespace warning is needed. Both exact own patches reverse --check pass; previous Ruby/search patches remain applied and untouched.
- Next iteration: inspect actual Grotesque Statue scan and physical Clue gain/prevention hooks to select a complete necessary prerequisite. Do not whitelist Statue or claim readiness; its five-Clue on-gain and optional once-round Sanity prevention are still required.

- Completion: all approved tasks complete. Sequential Playwright7/2/2 passed. Diff reviewed; git diff --check and both patch reverse checks pass. Integration choice is the user-authorized scoped local commit, keep current branch/workspace. No push, merge, publication or schedule changes. Temporary logs/snapshots under .superpowers/research-ruby remain untracked for audit and are excluded.
