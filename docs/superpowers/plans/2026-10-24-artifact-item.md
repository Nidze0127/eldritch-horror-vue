# Held Artifacts and Item Asset discard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** Permit exact held Ruby/Statue through ordinary Item Asset discards without discarding an Artifact.
**Architecture:** Retain Asset enumeration/handlers; remove only false ordinary Artifact applicability guard. Keep named ambush nested discard boundary.
**Tech Stack:** installed TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-artifact-item-design.md

## Global Constraints
Current directory/branch. No packages/worktree/push/merge/publication/schedule change. Preserve initial dirty index.ts/GameRoom.test.ts; baseline .superpowers/artifact-item. Only own applied registration patch for dirty GameRoom.test.ts; index unchanged.

## Review Focus
Actual cards say Item Asset, not Item possession. Ruby/Statue must never appear as selectable payment. With no Assets, discard no-op/cost declined. Restored choices revalidate held Artifact identity even when selecting an Asset. Asset discard may remove a prevention source; retained Statue usage must not reset. Nested ambush Item discard stays closed.

### Task1: Engine
- [x] RED artifact-item.test.ts: Ruby/Statue with one/two/no Item Assets; optional costs, restored owner/corrupt/injected Artifact choices and usage preservation.
- [x] encounter-assets.ts retain exact physical checks, return true for ordinary Asset-only discard; preserve nested ambush boundary. Existing enumeration and index handlers unchanged.
- [x] GREEN focused suites; historical held-ruby ordinary discard guard expectations updated.

### Task2: Integration and completion
- [x] Actual Cthulhu03 City real-room test: choice Asset-only, reject Artifact, owner JSON/reconnect, preserve Artifact/usage/deck. Register via exact own patch.
- [x] Same single independent reviewer examines corrected scope, substantial findings RED/fix.
- [x] Sequential lint/typecheck/test/build and three Playwright configs. Docs, diff, reverse check, scoped local commit, memory.

## Ledger
BASE37a60a0. Initial foundations unchanged. Actual encounter scans were inspected too late: initial author/reviewer mistakenly accepted the assumption Item means Item Asset. Author identified printed Item Asset distinction, reviewer independently viewed03/06 and withdrew prior approval. All mixed-discard/supply/public-field code and tests were reverted before commit, restoring own baselines and initially clean files only. Earlier final* logs concern abandoned design and are NOT final evidence. Corrected spec/plan self-reviewed and self-approved before new RED. No public discard, Artifact lifecycle, new metadata, or index implementation remains. GameRoom.ts was initially clean (earlier ledger incorrectly called it dirty); restored exact baseline. Explicit UTF-8 transformations.

Corrected RED12/12 expected unsupported -> GREEN144 focused, then unspent Statue/Whiskey-source regression passed13/13. Actual Ruby/03/06 scans viewed by author and same independent reviewer; reviewer explicitly withdrew mixed-lifecycle approval, then approved corrected final scope with156 independent focused tests and reverse-check. No final actionable findings. Actual room1/1 with JSON, private owner, Ruby injection rejection, actual reconnect, Asset-only discard and retained Artifact/deck/usage passed using permitted localhost. Logs corrected-* alone are final-scope evidence. Earlier final* logs concern abandoned code and are not completion evidence.

Initial source baselines retained: index SHA256 FBD68BCF116274B7F17154BEA18A5F2F80EF9E09FD6100D56DD3AD28321327B2 unchanged; GameRoom baselineBC640D2F523650BFDF2C5E320FBFB047CBC052CF7B8E9C61D49DEDC1C77499D6 restored unchanged. Own GameRoom.test registration patch is ALREADY APPLIED zero-context, depends on prior uncommitted prerequisites; reverse --check --unidiff-zero passes. No own index patch exists because final index is unchanged. Initially clean files restored after discarded proposal; only line endings normalized back to working convention. Combined workspace validation, not clean checkout without prerequisite applied patches.

Next candidate: actual General12 Sea Item-possession wording and parser. Distinguish card-type Asset instructions from trait-wide possession instructions before designing physical Artifact discard/reacquisition; do not repeat Cthulhu24/24 or Statue/ambush ability work. Other World remains separate. No new packages/worktree/push/merge/publish/schedule changes.

Final corrected sequential pnpm lint5/5,typecheck5/5,test8/8(engine1986,content166,protocol22,server342),build5/5 passed. Engine/server fresh; test5 matching cached tasks, build4 cached. Corrected final Playwright default7/7,Norman2/2,Spell2/2 passed sequentially. Evidence .superpowers/artifact-item/corrected-final-*. Initial room loopback retry/environment issues and abandoned-design checks are separate; final actual room1/1 passes. Independent reviewer final corrected scope156 tests and registration reverse check, no actionable findings. Staged diff inspected: eight scoped files; initial dirty source foundations excluded. No gameplay code changed after final checks.
