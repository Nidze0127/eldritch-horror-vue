# Exact Sword descriptor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. User selected current directory/branch, no worktree.

**Goal:** Reject unknown Sword effect fields consistently at engine entry points.

**Architecture:** Keep the existing pure Sword helper; add exact own enumerable key count to its literal contract.

**Tech Stack:** TypeScript; installed Vitest3.2.7, Nuxt4.5.2, Playwright1.63.0; cached pnpm10.28.0.

**Spec:** docs/superpowers/specs/2026-10-26-sword-descriptor-design.md

## Global Constraints

No dependencies, new rules, network commands or supported-card count changes. Preserve historical dirty foundations. Verification covers the combined workspace.

## Review Focus

Unknown nested fields must not silently enable partial effects. Key order must not matter. Normal metadata must remain valid. Validation must precede RNG and input mutation. Shared helper callers must retain canonical success.

## Task 1: Exact contract

- [x] Add table-driven scalar/nested-field rejection tests across board, named ambush and acquisition; assert no RNG/input mutation. Add reordered descriptor/metadata success control.
- [x] Observe expected RED before implementation in engine package cwd.
- [x] Add narrow key count; run full Sword suite GREEN.
- [x] Update architecture status and obtain one clean-context independent review. Fix substantive findings RED/GREEN.
- [x] Sequential root lint, typecheck, test, build; real multiplayer Sword tests; serial default/Norman/Spell browser configs.
- [x] Review diff, scoped commit, memory and next candidate.

## Ledger

Baseline bef2878. Predecessor 01a17909-c382-7492-81c0-9510500be402 completed; memory finalized 16:39:46Z. No concurrent iteration. Spec and plan self-reviewed/self-approved. Small repair selected from predecessor review rather than starting Lightning Gun audit; no expanded rule support. Execute inline. Logs retained under .superpowers/sword-descriptor for recovery.

Task1 implementation: RED6/68 admitted extra scalar/nested fields in all three real entry points. Initial throwing-RNG probe confirmed board reached dice; changed to counting real deterministic RNG so RED is explicit accepted-malformed assertions across all paths, not a thrown test error. GREEN68/68 after only Object.keys(effect).length===4. Positive canonical reordered-key/metadata control retained. Pure helper remains framework/content-schema independent.
Final review: sole clean-context /root/review_sword_descriptor no actionable findings; reviewer independently ran68/68. No deferred minors. Historical dirty prerequisites excluded from review, unchanged by author; full checks certify combined workspace. Non-JSON inherited/non-enumerable properties explicitly outside contract in spec, not runtime inputs.
Final checks so far: lint5/5(1cached),typecheck5/5(1cached),test8/8(6cached final; engine2653/content167 fresh in prior successful package runs, protocol23 cached;server399 fresh including Sword live2/2),build5/5(3cached). Initial content remaining-card-scans artwork test timed out5000ms under parallel root load, focused unchanged4/4 in776ms, root retry content167/167 passed. Then server sandbox294 fetch-failed cases; identical permitted loopback retry399/399. No timeout/config or unrelated code changes. Build passed sandbox first attempt. Sequential browsers pending.
Task1 complete: final serial permitted browsers default7/7(53.4s),Norman2/2(24.4s),Spell2/2(27.6s),all exit0. No product edits after focused GREEN/review. Diff and whitespace checked. Exactly five scoped clean-baseline/new files selected for commit. Historical dirty index.ts/GameRoom.test.ts unchanged by this run: SHA25630A3D4D41166DD35677A71C9FEC1D66CE1C24EA5FA82A37B433E8F463EF7E07E /B69A5FB6C029627F56420DB183F91686EB93D596CA11A8B1C1EF74140604D8D8, matching first recorded hashes this run. No own dirty-source delta, so no new patch needed; NEVER reapply historical patches. Foreign .superpowers/two exec docs preserved. No further rulings or deferred minors. User selected scoped local commit, no integration menu/worktree cleanup; preserve local evidence for automation recovery.
Next candidate remains complete Lightning Gun dependency audit from actual scan, both printed combat bonus and holder/every-Monster Health-loss action and all associated prevention/defeat/physical-return callers. Do not partially whitelist Lightning Gun or repeat completed Sword work. Artifacts8/14,Mythos28/51,Cthulhu24/24 unchanged. No dependencies,worktree,PR,push,merge,publish or schedule change.