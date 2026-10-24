# Sanctuary acquisition implementation plan

> Execute with superpowers:executing-plans inline in the current directory/branch, no worktree.

**Goal:** Complete live Sanctuary Acquire Assets choice.
**Architecture:** Private paid queue and owner-only front-ID decision, focused module; existing callers unchanged outside Sanctuary purchases.
**Tech Stack:** Nuxt4.5.2, Colyseus0.18.5, Vitest3.2.7, cached pnpm10.28.0.
**Spec:** ../specs/2026-10-24-sanctuary-gain-design.md

## Global constraints
Preserve dirty index.ts/GameRoom.test.ts; capture exact own applied patches. No new packages or external writes. General12 remains closed.

## Review focus
Physical pending cards during refill/recycle; Condition reverse privacy; decline validates same source as accept; restored bindings and one action; Bank Loan before optional discard.

### Task 1: Complete live acquisition
Files: packages/engine/test/sanctuary-gain.test.ts; packages/engine/src/sanctuary-gain.ts; index.ts private type/clone/purchase and decision dispatch; content assets descriptor/schema; protocol continuation; encounter-item-rewards immediate guard.
Interfaces: PurchaseGainCheckpoint and advanceSanctuaryPurchase(state, content, context, events) returning error or done; bound source validator for resume.
- [x] Write contract tests and run package-local Vitest; expected RED missing descriptor/choice.
- [x] Implement private queue and dispatch, descriptor and immediate guard; expected focused GREEN.
- [x] Add live room reconnect/privacy tests registered through existing room harness; expected two-peer pass.
- [x] Independent fresh-context review; reproduce material findings RED and fix GREEN.
- [x] Sequential lint/typecheck/test/build and default/Norman/Spell Playwright; expected all exit0.
- [x] Update status/docs, review diff, exact patches reverse --check, scoped commit.

## Ledger
Pre-flight: single task; no shared task interfaces. Self-review and self-approval complete. Baseline d206d92; dirty originals backed up in .superpowers/sanctuary-gain. Native PowerShell/Python commands substitute POSIX task helper scripts on Windows; ledger and test logs retained here/.superpowers.

Progress: initial RED22/22 proved missing descriptor/choice; GREEN21/22 exposed an invalid test fixture (Detained forbids acquiring Assets before any purchase). Excluded unreachable Detained starting state rather than weakening action rules. Added orphaned-paid-queue test RED1/22 -> GREEN22/22. Added later Private Care/Ritual ordering coverage; focused39/39. Live two-peer restore/reconnect1/1 after sandbox fetch-failed, identical permitted loopback retry passed. Browser fixture lint revealed server non-strict discriminant narrowing; explicit ok===false fixes type narrowing without changing behavior. No product rule deviation.

Final review: one independent fresh-context reviewer viewed the scan and ran24/24 focused tests. Two P2 findings reproduced by four regressions (RED4/28): exhausted final Reserve refill after sequential immediate Service discards, rollback of its second recycle, and stale purchase offer after Sanctuary leaves Reserve. Fixed both in one pass: refill recycles whenever drawing exhausts the current deck, and every selected Asset must remain in Reserve before payment/queuing. GREEN43/43 including Ritual regression suite. No declined judgments, deferred minors or unresolved findings.
Browser fixture first failed because its minimal GameContent omitted the real Spell catalog while retaining live Spell inventory. Added canonical baseGameSpells; this is fixture repair, not a game rule change. Full content suite also caught an overly broad test-count edit (value1 count); restored original14 while retaining newly supported effect count15.

Final baseline checks: lint5/5 and typecheck5/5; test8/8 (engine2099/content166/protocol22/server348, two caches). Build sandbox EPERM creating generated .output/server/node_modules/unhead; identical permitted retry build5/5 (four caches). Checks validate combined dirty workspace, not clean checkout without earlier applied prerequisite patches. Source scan SHA256075583c0921f2af9e268ef90af5d8bd25880c0fcd612531f657ddf52c5348e42 confirmed.
Own zero-context patch files for the two dirty originals pass git apply --reverse --check --unidiff-zero. They are already applied; never apply twice. No prior source foundations are staged.

Final sequential browser configurations passed default7/7, Norman2/2, Spell2/2, Sanctuary2/2. Dedicated Sanctuary tests exercise accept/decline after reload, guest UI privacy and no replay after second reload. Logs .superpowers/sanctuary-gain. Final staged diff --check clean; both dirty-source own patches reverse --check --unidiff-zero pass. Scoped local commit contains18 files, excluding both dirty originals and .superpowers. No push/merge/publish/worktree/schedule change.

Next candidate: actual Delivery Service scan, supported Item transfer callers, same-space/recipient legality, physical conservation and private paid queue interactions. Design the smallest complete live acquisition slice with fresh self-approved spec/plan. Do not enable General12 until every possible immediate Service reward executes fully; do not repeat Sanctuary or completed Cthulhu/Artifact work. No unfinished gameplay tasks remain in this iteration.
