# Held Statue ambush Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** Honor Statue Sanity prevention in existing named ambushes.
**Architecture:** Reuse private damage_reaction, physical payment and usage ledger; calculate Horror after Will before Strength.
**Tech Stack:** Installed engine TypeScript/Vitest, Colyseus0.18, Playwright; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-ambush-statue-design.md

## Global Constraints
Current directory/branch; no packages/worktree/push/merge/publish/schedule change. Dirty index.ts and GameRoom.test.ts foundation preserved in .superpowers/ambush-statue; commit only own already-applied zero-context patches after reverse check. No broad possession support.

## Review Focus
- Final Will successes determine net loss before reaction; Strength waits.
- Decline revalidates original unique source and payment even after JSON.
- Spent/unpayable Statue stays valid without offering a reaction.
- Separate earlier Sanity loss cannot reuse the once-round ability.
- Existing colleague Assets, city aura, Item discard and awakening guards remain.

### Task1: Engine
- [x] New test/ambush-statue.test.ts: exact profile/JSON/owner, accept and decline, lethal, no loss, usage and physical corruption; watch expected RED via package cwd Vitest.
- [x] Modify encounter-assets.ts to admit exact Statue but keep Asset prevention guards; index.ts convert ambush_horror into existing ordinary loss before effects extraction.
- [x] Update historical ambush-ruby.test.ts Statue expectations; focused suites GREEN.

### Task2: Integration and completion
- [x] New server AmbushStatue.test.ts registered through own dirty-source patch: real two-peer owner/JSON/reconnect/corruption and loss once.
- [x] One fresh-context final reviewer; reproduce significant findings RED and fix.
- [x] Sequential pnpm lint,typecheck,test,build and default/Norman/Spell Playwright; architecture status, diff review, scoped local commit and memory.

## Ledger
BASE ad122e3. No unfinished iteration. Actual Statue front viewed, memory supersedes stale prompt candidates;24 Cthulhu sections already done. Self-review spec coverage/types/review focus complete; self-approved design and plan as explicitly authorized. Using executing-plans, TDD and systematic-debugging. Baseline dirty sources copied before changes. Keep manual ledger/baselines for provenance rather than deleting shared scratch storage.

Engine RED15/16 expected unsupported -> GREEN100/100 focused (18new). Existing historical tests updated to the implemented boundary; one assertion corrected because living players omit defeated rather than storing false. Partially successful Will pins net1 loss; actual Cthulhu3 Sea pins once-round across separate3-loss/Horror effects. Systematic diagnosis: room sandbox fetch-failed is loopback restriction; permitted retry reached real sockets. Corrupt restored decision rejected earlier by dynamic Artifact preflight, so asserted its actual ARTIFACT_EFFECT_UNSUPPORTED code. No product workaround. Root installed TS7 differs from engine5.9.3; engine uses installed package compiler. Colyseus0.18.5/schema5.0.32, Vitest3.2.7, Playwright1.63.0.

Real two-peer room2/2 passed with actual disconnect/reconnect, JSON/source substitution, owner privacy and stale decision. Independent clean-context final reviewer review_ambush_statue: no actionable findings; actual front visually checked,51/51 focused and both own reverse checks passed. No reviewer edits. Final sequential cached-pnpm lint5/5,typecheck5/5,test8/8(engine1973/server341 fresh, content166/protocol22 cached),build5/5(4cached) passed. No root Vitest; Turbo uses package cwd. Default Playwright7/7, Norman2/2, Spell2/2 passed sequentially. Logs .superpowers/ambush-statue. Only post-check test edit corrects an inaccurate investigator comment; no executable change.

Own dirty-source patches are ALREADY-APPLIED zero-context deltas only, never apply twice; both reverse --check --unidiff-zero pass. Baseline SHA256 index E4B90C0390C3A6C30DAF75B7CC1B021C0BE0CB90FA5A8AE5D3BA32E374D029CC; GameRoomTest1BAAE8897406BE7227ECF3FF19911FC9A591D70F1FD279B50346B8C2461A28B1. Patches depend on all prior already-applied dirty prerequisites (Ruby/search/Research/prevention/Statue); full checks validate combined workspace rather than clean checkout. Originals and .superpowers remain outside commit. No packages/worktree/push/merge/publish/schedule changes.

Next candidate: Artifact Item-discard applicability in ordinary Location/Research. Inspect actual supported discard/cost scans and printed physical Artifact discard lifecycle before choosing a complete slice; encounterItemAssetIds/canPayEncounterCost/choice handlers currently enumerate only Assets and conservatively reject held Artifacts. Do not remove that guard until physical Artifact destination/shuffle, mixed Item selection, prevention-source disappearance, restored choice validation and once-round ledger behavior are complete. Other World is separate. Do not repeat completed Cthulhu parser/acquisition or named Statue ambush work. Fresh design/plan required.

Final diff reviewed, both own patches reverse-check and staged diff whitespace clean. Finishing-a-development-branch follows the explicitly authorized keep-current-branch/scoped local commit option; no merge/push menu needed. All plan tasks complete, no deferred findings.
