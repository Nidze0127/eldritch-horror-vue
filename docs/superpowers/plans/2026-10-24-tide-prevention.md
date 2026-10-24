# Tide of Despair Prevention Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox syntax.

**Goal:** Enable printed Item prevention before Tide's simultaneous loss.
**Architecture:** private tideOfDespairLoss uses MythosLossCheckpoint; shared source binding and generic decision, caller-specific completion.
**Tech Stack:** installed TypeScript5.9.3/Vitest3.2.7, Colyseus0.18.5(core0.18.14)/SDK0.18.2, Nuxt4.5.2/Vue3.5.42, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-tide-prevention-design.md

## Global Constraints
Server authority; pure engine; hidden checkpoint; no new packages; current branch without worktree. Preserve dirty sources; own exact already-applied patches only, reverse --check. No push/merge/publish/schedule changes.

## Review Focus
- Colleague owns reaction while recipient owns Tide choice.
- Simultaneous lethal loss clears checkpoint before defeat continuation.
- Blessed bypass does not spend Items.
- JSON clone retains exact source and card identity, including decline.
- Next seat and stale commands cannot repeat completed loss.

## Task1: Engine vertical slice
Files: new packages/engine/test/tide-prevention.test.ts; index.ts private field/clone, Tide branch/continuation, generic prevention dispatch; mythos-prevention.ts caller title.
Interfaces: tideOfDespairLoss?: MythosLossCheckpoint; continueTideOfDespair(state,content,context?) -> CommandResult; existing offerMythosPrevention adds optional title argument.
- [x] Write tests for private colleague acceptance/decline/partial, Blessed bypass, lethal defeat resume, unchanged Clues, wrong owner, invalid restored source/card, JSON exactly once and seat order.
- [x] Run package-cwd Vitest; verify absent reaction failures RED.
- [x] Implement checkpoint before damage and dispatch shared prevention to exact caller; clear before defeat/seat completion; preserve awakening boundary.
- [x] Run focused Tide, existing Mythos and prevention tests GREEN.

## Task2: Room, review, delivery
Files: own GameRoom.test.ts delta, architecture doc, exact patches and this ledger.
Interfaces: generic mythos_damage_prevention already routed with context and private engine state persistence.
- [x] Real two-peer test acceptance/decline, owner denial, private reconnect/JSON resume, loss once.
- [x] Independent fresh-context final reviewer; material findings RED/GREEN.
- [x] Sequential pnpm lint/typecheck/test/build and default/Norman/Spell Playwright, inspect diff, reverse-check patches, scoped local commit.

## Self-review and ledger
Self-approved spec and plan under delegated user authority. All review risks mapped to Task1/2 tests. BASE2268d56; dirty index.ts/GameRoom.test.ts copied byte-for-byte to .superpowers/tide-prevention; other untracked .superpowers preserved. Previous iteration complete. All checks exercise combined workspace with prior applied prerequisite patches.

- Task1 complete: RED12/16 failures for absent prevention; GREEN148/148 (new16, existing Mythos prevention15, Mythos61, encounter56). Explicit private clone retained Tide checkpoint. Actual scans verified before design. Shared interfaces Task1->Task2: existing mythos_damage_prevention and private state persistence agree, no server/protocol change needed.
- Task2 real room: initial sandbox fetch-failed reproduced; permitted loopback retry2/2 pass. Acceptance/decline, private colleague ownership, JSON restore, socket reconnect, second seat and stale command covered. No product workaround.
- Own exact already-applied index/GameRoomTest patches both reverse --check pass; baseline foundations remain outside commit. Review pending.

- Independent final reviewer /root/review_tide_prevention (clean context) visually verified all three scans, reviewed scoped diffs, lifecycle/privacy/source identity/defeat/restoration/replay and both patch reverse checks. No actionable findings; independently ran230/230 engine tests. Reviewer room attempt collided with author's full server suite at port2568; no listener stopped. Author live2/2 and full server320/320 passed.
- Final sequential pnpm lint5/5, typecheck5/5, test8/8 all fresh (engine1767/content166/protocol22/server320). Initial build failed sandbox EPERM mkdir in generated .output/server/node_modules/nostics; same build outside sandbox passed5/5 (4 cached); no product change. Systematic diagnosis kept generated-output permission failure separate from game logic. Default Playwright7/7; remaining configs pending.

- Norman Playwright2/2 passed; Spell in progress. Scope self-review confirms unchanged Blessed and payments, private checkpoint cleared before defeat, retained original Mythos and remaining seats. No reviewer findings or deferred minors. Integration chosen by original user authority: scoped local commit in current branch; finishing-a-development-branch keep-as-is, no worktree/merge/push.

- Final: Spell Playwright2/2 passed; complete sequential browser sequence7/2/2. No remaining approved task. Both own patches reverse --check and staged diff --check passed. No product changes after final checks. Logs retained in .superpowers/tide-prevention as recovery baselines for dirty foundation policy (not committed).
- Next candidate: Heat Wave's selected3 Health ordinary-loss branch, after verifying its printed scan and defeat/Delayed progression; reuse live Item prevention with caller-bound completion. Other remaining loss callers, combat Horror-before-Strength and both Statue deck-gain hooks still required before Statue admission. Cthulhu remains23/24.
