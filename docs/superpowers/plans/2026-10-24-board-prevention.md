# Board Combat Prevention Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** caller-safe Whiskey/Bandages reactions in live standard board combat.
**Architecture:** private stage checkpoint; existing raw calculator called separately for Horror/Strength; existing physical prevention helpers with combat continuation.
**Tech Stack:** TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-board-prevention-design.md

## Global Constraints
Current branch/directory, no worktree/push/merge/publish/schedule change. Preserve dirty foundations via exact already-applied patches; no Statue admission.

## Review Focus
- Horror defeat cannot consume Strength RNG.
- Restored decline validates the original Monster and physical Item.
- Strength Monster damage and Health defeat remain simultaneous.
- Pending reaction cannot advance encounter or mark Monster encountered early.
- Private clone, reconnect and JSON never repeat rolls, loss or pool return.

## Task1 Engine and protocol
Files: dirty packages/engine/src/index.ts; new board-combat.ts and board-prevention.test.ts; packages/protocol/src/index.ts.
Interfaces: BoardCombatCheckpoint stores stage, immutable binding, raw result and current MythosLossCheckpoint; continueBoardCombat(state,content,context) -> CommandResult is internal; combat_damage_prevention uses existing RESOLVE_DECISION command.
- [x] Write/run RED tests for stage timing, prevention amounts, lethal rescue/decline, restoration/binding, conservation and progression.
- [x] Implement stages and reaction dispatch; preserve direct helper behavior; run focused board/combat/engine suites GREEN.

## Task2 Delivery
Files: new server test, dirty GameRoom.test.ts registration, architecture status and exact own patches.
- [x] Real two-peer ownership/private JSON/reconnect tests accept/decline.
- [x] One independent clean-context reviewer; reproduce important findings RED then GREEN.
- [x] Sequential lint/typecheck/test/build, default/Norman/Spell Playwright, diff and reverse checks; scoped commit.

## Ledger
BASE6fa56a9. No unfinished prior iteration. Spec and plan self-reviewed/self-approved under explicit user delegation. Dirty originals saved byte-for-byte in .superpowers/board-prevention; tests validate combined workspace with prior prerequisites. Ruling: two existing raw calculator calls preserve its validation and deterministic dice behavior without adding unused primitives; direct helper does not advance encounters, command continuation does.

Task1: initial RED15/19; GREEN98/98 board/combat/engine. Self-review found raw damage must be prevented before resource capping; two added tests RED2/21 then GREEN100/100. First raw-fix script used package cwd with root-relative path and changed nothing; rerun at root, no product workaround. Type narrowing corrected after actual engine typecheck. No new dependencies or unsupported card admission.

Task2: real room2/2, sandbox fetch failed then identical permitted loopback retry passed. Both stages survive JSON/manual clone; owner reconnect resumes original choice; precisely four dice rolled once. Independent clean-context reviewer /root/review_board_prevention: no actionable findings; actual Whiskey/Bandages fronts read, focused27/27, both reverse checks. Excluded prior dirty foundations/Statue/on-gain/Artifact/Spell expansion as scoped; these remain unsupported, no readiness promotion. Source unchanged after review; strengthened existing excluded-holder test to produce actual losses, rather than successful no-loss rolls.

Sequential lint5/5, typecheck5/5; full test8/8 fresh including server330. Final test rerun after stronger assertion and build/browser sequence pending. Baselines/own zero-context patches remain in place; never apply twice.

Final test8/8 passed after strengthened excluded-holder loss assertions (engine1859/content166/protocol22/server330), build5/5 passed. No source changes after review. Default/Norman/Spell browsers running strictly sequentially with shared Nuxt lock respected.

Task1 complete: focused100/100 and full engine1859/1859. Task2 complete: real-room2/2, independent review clean, sequential lint5/5/typecheck5/5/test8/8/build5/5 and default/Norman/Spell Playwright7/2/2. Both zero-context reverse --check --unidiff-zero checks pass; staged diff --check clean. Finishing-a-development-branch uses explicitly authorized current branch scoped commit, no merge/push/publish/worktree/schedule change. Preserve .superpowers baselines as patch provenance.

Next candidate: complete held-Artifact applicability in live encounters starting with already fully implemented Ruby (exact canonical descriptor/unique physical identity, with all existing rejection sites inspected), as a used prerequisite for Statue. Do not automatically whitelist Statue; its full ordinary-loss reaction/physical Clue payment/round usage plus both deck-gain five-Clue hooks still required. Do not repeat completed Mythos or standard combat Item checkpoints. This is orientation, not an approved next design.
