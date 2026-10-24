# Item possession Implementation Plan

> REQUIRED SUB-SKILL: superpowers:executing-plans inline in current directory/branch.

**Goal:** Execute General08 City and General12 Sea Item-possession instructions for Asset-only holdings.
**Architecture:** Distinct parser node, recursive held-Artifact preflight, existing conserved Asset owner selection/discard.
**Tech Stack:** installed TS5.9.3, Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-item-possession-design.md

## Global Constraints
No packages/worktree/push/merge/publish/schedule change. Preserve initial dirty index.ts/GameRoom.test.ts; baselines .superpowers/item-possession. Only own applied zero-context patches for these files.

## Review Focus
Item possession differs from Item Asset. Held Artifact rejection before recovery/dice, including restored choice. Duplicated Item sources reject before RNG and on acceptance. No Items means no-op. Recovery precedes test once across JSON/rerolls. Existing Artifact/Item Asset admission unchanged.

### Task1: Engine vertical slice
- [x] Add item-possession.test.ts using canonical locationEncounterRule08/12; observe unsupported RED.
- [x] Add distinct discard_item_possession effect/parser/label in encounter-instructions.ts; optional costs remain closed.
- [x] encounter-assets.ts recursively rejects any held Artifact for this instruction and includes new node in Item conservation checks.
- [x] index.ts existing mandatory selection/effect/choice branches accept the new node, label Item possession, reuse Asset physical discard. No new lifecycle or command.
- [x] GREEN focused parser/item/Artifact suites; diagnose unexpected failures with systematic-debugging.

### Task2: Integration and completion
- [x] ItemPossession.test.ts real two-peer General12 choice, JSON/reconnect/owner/injection and physical discard; exact registration delta only.
- [x] One independent clean-context final reviewer; important issues RED/fix.
- [x] Sequential root lint,typecheck,test,build and default/Norman/Spell Playwright. Update docs, diff/reverse-check, scoped commit and memory.

## Ledger
BASE2365193. No unfinished iteration. Read memory/AGENTS/CODEX/relevant docs/status/log/diff/dependencies. Actual08/12 scans viewed; official FFG Reference Guide p5 checked. Decision deliberately keeps Artifact domain closed rather than incorrectly recycle Artifacts immediately. Self-review: each contract maps to tasks1/2; self-approved. RED/GREEN pending. Initial baselines copied before edits. Checks validate combined dirty workspace, not clean checkout missing prior applied prerequisites.


Execution: RED8/11 expected ENCOUNTER_UNSUPPORTED/parser rejection, then GREEN40 focused; added physical-Clue reroll/JSON recovery-once case ->41/41. Real room1/1 passed via permitted loopback, with owner rejection, JSON, actual reconnect, injection rejection, conserved Asset discard, Artifact deck/usage unchanged and private deck absent from guest. Sandbox initial fetch-failed; permitted fixture failures diagnosed as nonexistent catalog export and omitted initialized regional decks, fixed only in new fixture. First test command accidentally selected global launcher from package cwd, interrupted and replaced by absolute cached pnpm path; no production workaround.

Independent fresh-context reviewer review_item_possession viewed actual08/12 scans, compared exact source baselines, passed25/25 focused tests, no important findings. Reviewer room attempt collided on2568 during author full gates, stopped own process; author focused room and full server suite passed. No extra reviewer dispatched.

Sequential final lint5/5,typecheck5/5,test8/8(engine1998,content166,protocol22,server343),build5/5 pass. Engine/server fresh; other matching tests cached, build4 cached. Evidence .superpowers/item-possession/final-*. Full checks validate combined workspace, not clean checkout without applied prerequisite patches. Own index/GameRoomTest deltas ONLY as already-applied zero-context patches; both reverse --check --unidiff-zero pass. Initial dirty foundations excluded from staging. No packages/worktree/push/merge/publish/schedule change.

Next: complete Artifact faceup discard/search/recycle lifecycle before relaxing genuine Item-possession restriction. Read FFG Reference Guide p5 and all inventory/gain validators first. Do not conflate Item Asset with Item possession or immediately shuffle a discarded Artifact into a nonempty deck. General08/12 supported Asset-only domain is complete; all24 Cthulhu sections remain complete. No unused primitives introduced.

Final sequential Playwright default7/7,Norman2/2,Spell2/2 passed. No code changes after final verification. Baseline index SHA256 FBD68BCF116274B7F17154BEA18A5F2F80EF9E09FD6100D56DD3AD28321327B2; GameRoomTest F640D992E8F947EF15FAB655C1753E91EA9364D07939BB66D2E4ADFC036A4D86. Only10 scoped files staged; source foundations and .superpowers excluded.
