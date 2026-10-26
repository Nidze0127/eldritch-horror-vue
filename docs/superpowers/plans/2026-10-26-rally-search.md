# Rally the People Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in the current directory/branch.

**Goal:** Complete Rally's bottom-first Asset search and mandatory empty-result shuffle.
**Architecture:** Retain private authoritative helper and existing ADVANCE_MYTHOS completion; no new API.
**Tech Stack:** TypeScript ES2022, Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-26-rally-search-design.md

## Global Constraints
Preserve dirty/untracked foundations; exact already-applied patches only for dirty originals. No packages/worktree/push/merge/publication/schedule changes. Checks certify combined workspace.

## Review Focus
Bottom search must not become top search. No-result must shuffle without granting reserved/held Allies. Rejected owners consume no RNG. Missing RNG cannot alter input or complete Event. JSON restoration and duplicate commands cannot rerun completed search.

## Task 1: Caller correction RED to GREEN
Files: new packages/engine/test/rally-search.test.ts; modify packages/engine/src/index.ts and existing clean packages/engine/test/mythos-reckoning.test.ts.
Interface: gainAllyAssetFromDeck(GameState,string,GameContent,EngineContext):CommandResult unchanged, sole ADVANCE_MYTHOS caller.
- [x] Add deterministic regressions for all Review Focus conditions plus fallback and empty/singleton; run package-cwd Vitest and confirm semantic failures.
- [x] Search reversed copy of private deck to identify bottommost matching physical ID; splice its original index. Execute existing shuffle before unavailable return.
- [x] Update existing successful-gain literal expectations to bottom-first, run new and existing Mythos suites GREEN.

## Task 2: Room integration and certification
Files: new apps/server/test/RallySearch.test.ts, registration in dirty apps/server/test/GameRoom.test.ts, update docs/rules/base-game-mythos.md; new architecture note and exact already-applied source patches.
- [x] Add two-peer restored absent-Ally and bottom-selection room cases, including unauthorized command/no private leak/conservation/completion once.
- [x] Run real room tests; one sole fresh-context independent reviewer of spec/plan/change/scan; reproduce substantial findings RED to GREEN.
- [x] Sequential pnpm lint,typecheck,test,build; serial default,Norman,Spell Playwright configs.
- [x] Compare dirty-original baseline to current, save only own exact patch; git apply --reverse --check each patch. Review staged diff; scoped local commit and timestamped memory.

## Execution ledger
Preflight: memory, AGENTS/CODEX, Git status/diff/log, unfinished journals and installed versions read; latest24360d5 iteration complete, no unfinished implementation. Two historical dirty originals and unrelated untracked files preserved. Only one gainAllyAssetFromDeck caller. Root cause: no-result early return precedes shuffle, findIndex scans top instead of printed bottom. Spec and plan self-reviewed/self-approved; executing inline per user delegation. No independent design review for this small change; one final reviewer only.

Task1 complete: RED3/6 semantic failures (no shuffle, top Ally, missing RNG silently completes) -> GREEN67/67 including existing Reckoning suite. Existing fixture expectation correction initially also swapped its original-input assertion; restored the literal original order and reran GREEN. No production repair beyond planned helper. Task2 room2/2 fresh with permitted loopback after sandbox fetch-failed; two real peers and JSON both branches pass. Exact own patches captured against pre-edit snapshots; originals remain dirty. No plan deviations or new project rulings.

Final independent review /root/review_rally_search: no actionable findings or deferred minors. Reviewer independently viewed yellow05, extracted publisher PDF pp6/10, reran67/67 and reverse-checked both own patches. Declined only unrelated foundations/general RNG validation; these remain the explicitly excluded preexisting domain, not evidence of certified wider behavior. No substantial fix pass required.

Sequential final root lint5/5 (3 cached), typecheck5/5 (3 cached), test8/8 (5 cached; fresh engine2352 and server376, content166/protocol23 cached), build5/5 (4 cached) passed. Strict serial permitted default7/7(30.9s), Norman2/2(15.9s); Spell2/2(18.7s) passed. Real room2/2 separately fresh. Tooling-only failures: official CDN503, default Python missing PDF libraries, bundled Python default console encoding; used existing bundled pypdf with explicit UTF-8 and publisher PDF mirror, no package installation. No product fix warranted.

Next candidate: this search correction is complete; do not repeat it. Investigate Rally's separate immediate empty Asset deck lifecycle against Reference Guide Discarding and existing recycleEncounterAssets/gainEncounterItem callers. The existing Ally helper has no pre/post recycle, unlike completed terminal Item/Weapon rewards; verify reachable last-card/discard cases and full caller tests before designing a scoped live fix. No automatic generic RNG hardening or unused helper. Yellow19 remains independently awaiting the previously requested human Search ruling, no repeated question/research.

Task2 complete: all final checks passed; no code changes after certification. Both own patches reverse-check; diff whitespace clean. Finishing-a-development-branch uses existing scoped-local-commit authorization; no merge/push/publication or schedule changes. Only clean/new own files plus exact dirty-original patches staged. Historical originals and unrelated untracked records remain unstaged. Logs .superpowers/rally-search.
