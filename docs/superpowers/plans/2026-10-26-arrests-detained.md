# Arrests Detained identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in current branch, as explicitly requested.

**Goal:** Reject noncanonical Detained inventory before Arrests consumes a Weapon or RNG.
**Architecture:** Tighten the existing private caller validator in arrests.ts. No global gainCondition change.
**Tech Stack:** pnpm10.28.0, TypeScript, Vitest3.2.7, Colyseus core0.18.14/testing0.18.5, Nuxt4.5.2, Playwright1.63.0.
**Spec:** docs/superpowers/specs/2026-10-26-arrests-detained-design.md

## Global constraints
Server authority, engine purity, private Condition supply, existing unavailable semantics, no packages/worktree/push/merge. Preserve historical dirty index/GameRoomTest without staging. Tests certify combined workspace with applied historical prerequisites.

## Review focus
- Counterfeit kind entries and canonical IDs retagged to another kind.
- Ambiguous catalog identity across kinds, not only detained-filter duplicates.
- Restored failure choice must reject before Weapon discard and token draw.
- A holder cannot have two Detained copies; exhausted supply remains valid.
- Actual two-client reconnect and unchanged private projection/owner choice.

## Task 1: repair the used acquisition boundary
Files: packages/engine/src/arrests.ts; packages/engine/test/arrests.test.ts.
Interfaces: detainedValid(state, content): boolean remains private and consumed by existing start/restoration paths.
- [x] Write regression cases listed in spec; run package-cwd Vitest arrests tests; expect failures accepting invalid inventories.
- [x] Validate exact catalog identities/kinds and physical held/supply inventories at existing boundary. Run same tests and related Detained/Reckoning tests; expect green.

## Task 2: multiplayer verification and delivery
Files: apps/server/test/Arrests.test.ts; docs/architecture/arrests-detained.md.
- [x] Extend existing two-peer lifecycle with restored counterfeit supply rejection and successful recovery. Run real room tests.
- [x] One independent fresh-context reviewer of exact own diff/spec/plan; reproduce substantial findings RED then fix GREEN.
- [x] Sequential pnpm lint, typecheck, test, build; serial default/Norman/Spell Playwright. Review diff and baseline hashes; scoped commit then memory.

## Execution ledger
Spec and plan self-reviewed/self-approved 2026-10-26. Inline execution as requested; own scratch .superpowers/arrests-detained. Preflight: no new interfaces between tasks; room tests consume unchanged Arrests behavior. Previous chat completed commit7fa7dc8/checks/memory. Historical dirty sources snapshot hashes saved; unrelated untracked files preserved.
Ruling: prioritize reproducible supported acquisition defect over new full green17; cost is delayed expansion. No partial green17 code or repeated audit.

## Resumed execution — 2026-10-26
Predecessor01a176c5-e8e3-79b3-8355-28fc3e70d9f8 failed with usage-limit error after writing this spec/plan, no runtime edits. All other listed workers inactive. Resumed existing self-approved scope rather than starting another iteration. Native Windows inline scripts/logs used instead of shell sdd wrappers; current branch/cwd expressly authorized by user. Installed pnpm10.28.0/Vitest3.2.7/Nuxt4.5.2/Playwright1.63.0 verified; no framework-specific API change.
Task1: RED20/37 (bad catalog/held state reached RNG instead of content rejection); GREEN37/37 after exact three-copy catalog and single-kind-per-holder validation. Four checkpoints × six corruption classes. Existing finite exhausted/held and all prior tests pass. No broad Condition acquisition changes.
Task2: real-room sandbox fetch failure; identical permitted loopback retry2/2. Restored counterfeit supply and double-held inventory reject atomically, preserve Weapon/private checkpoint and recover on valid state; existing real reconnect/reroll/owner/stale/privacy paths retained. Review and final sequential checks pending.

Task1: complete; focused Arrests/Detained/Reckoning120/120. Sole clean-context reviewer /root/review_arrests_detained found no actionable findings/minors, independently37/37; no reviewer edits. Author re-viewed actual Detained01 and yellow15 fronts; printed order unchanged.
Task2: complete; sequential lint5/5(3cached), typecheck5/5(3cached), test8/8(5cached; engine2448 and server387 fresh, content167/protocol23 cached), build5/5(4cached). Strict sequential permitted Playwright default7/7(33.1s), Norman2/2(16.7s), Spell2/2(19.3s). No product edits after verification. Logs .superpowers/arrests-detained.
Ruling: existing spec/plan were created by interrupted predecessor for this SAME unfinished iteration; resumed and completed them, not unrelated untracked foundations. They are included with new architecture doc and three initially clean source/test files. Historical dirty index.ts/GameRoom.test.ts hashes exactly match predecessor baseline; no own deltas/patches there. Checks certify combined dirty workspace, not a clean checkout lacking earlier applied prerequisites. Unrelated .superpowers/two exec docs remain outside scoped commit.
Final review/diff/whitespace checked; local scoped commit authorized. Keep current branch/cwd as explicitly requested; finishing workflow requires no merge/push menu because user already forbids those actions. No packages/worktree/push/merge/publish/schedule changes. Next: complete green17 gameplay per patrolling dependency audit; do not repeat this acquisition repair or audit.
