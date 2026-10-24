# Unexpected Betrayal Prevention Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** prevent Unexpected Betrayal ordinary Health loss while retaining its selected Ally.
**Architecture:** private unexpectedBetrayalLoss extends MythosLossCheckpoint with allyAssetId. Existing decision and source helpers; caller owns damage/discard/defeat progression.
**Tech Stack:** TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, pnpm10.28.0; no packages.
**Spec:** docs/superpowers/specs/2026-10-24-betrayal-prevention-design.md

## Global Constraints
Current directory/branch inline; preserve dirty foundations in index/GameRoomTest and commit only own already-applied patches. No push/merge/publish/schedule change. Pure engine/private state, same source validation even on decline.

## Review Focus
Exact Ally substitution/duplication; colleague ownership; JSON private clone; lethal discard before defeat; next seat and stale decision.

## Task1 Engine
Files: index.ts; new betrayal-prevention.test.ts. Interfaces: unexpectedBetrayalLoss?: MythosLossCheckpoint & { allyAssetId:string }; continueUnexpectedBetrayal(state,content,context?) -> CommandResult.
- [x] RED tests full/partial/decline, no valid source, privacy, restored source/Ally/card/lifecycle tampering, defeat and awakening rollback.
- [x] Implement checkpoint/manual clone/caller validation; damage then exact Ally discard once, clear before progression; generic prevention dispatch to this caller.
- [x] GREEN focused suite including prior Mythos prevention.

## Task2 Delivery
Files: new server BetrayalPrevention.test.ts, registration exact patch, architecture status, own index patch.
- [x] Real two-peer acceptance/decline/reconnect/JSON/once-only tests.
- [x] One fresh-context final reviewer, substantive findings RED/GREEN.
- [x] Sequential pnpm lint/typecheck/test/build then default/Norman/Spell Playwright; diff and reverse checks; scoped local commit.

## Ledger
BASE51f7849. Prior iteration complete. Self-review/spec coverage complete; self-approved. Baselines copied byte-for-byte into .superpowers/betrayal-prevention. Use existing directory per explicit mandate; retain baseline evidence. No implementation yet.

Task1 complete: initial fixture omitted trait content for Items; diagnosed via existing trait preflight, corrected before true RED14/17 (missing reaction). GREEN63/63 across four caller suites. Root pnpm exec cannot find package-local Vitest; corrected to package directory. Task2 live room2/2 after sandbox fetch-failed -> permitted loopback retry. No product change needed. Patch files generated from exact pre-edit baselines; review pending.

Independent final reviewer /root/review_betrayal_prevention (clean context) viewed all three scans and reviewed exact patches/new tests; no actionable findings, independently17/17 engine, both reverse checks passed. Sequential lint5/5 and typecheck5/5 (3 cached each), test8/8 (engine1799/server324 fresh; content166/protocol22 cached), build5/5 (4 cached). Default Playwright7/7, Norman2/2; Spell2/2, sequential. No product edits after reviewer/full checks.

Ruling: retain local baseline/log workspace because the committed exact own patches depend on pre-existing dirty foundations. Current branch retained per explicit automation instruction, no worktree/push/merge/publish/schedule change. Checks exercise combined workspace rather than clean checkout lacking applied prerequisites.

Next candidate: caller-safe standard board combat Horror-before-Strength loss reaction is a direct missing Statue prerequisite. Reinspect resolveCombatEncounter/resolveStandardCombat, actual Monster checks and live callers before design. Currently monolithic calculation consumes Strength RNG before ordinary-loss reactions and rejects carried Assets but not Artifacts. Choose a complete live Whiskey/Bandages combat checkpoint preserving exact Monster instance, Horror before Strength, defeat/RNG/physical token conservation and JSON owner-only continuation. Keep unsupported carried-possession/awakening boundaries closed; no Statue whitelist. Health-only Torn Asunder/Blood Flows and deck-gain hooks remain separate future work; do not repeat completed Mythos callers.

Final2026-10-24 07:19 UTC: all approved tasks complete. Full diff reviewed, own exact patches reverse-check pass. Scope: own new files, previously clean shared status doc and own already-applied patches only; source originals remain dirty outside commit. No product changes after full verification.
