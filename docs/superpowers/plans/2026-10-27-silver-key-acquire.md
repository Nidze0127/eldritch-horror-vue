# Silver Key acquisition payment implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline, in the existing directory and branch.

**Goal:** Complete zero-cost Silver Key payments in Acquire Assets tests without admitting the card.
**Architecture:** Shared reroll options/dispatch consume the existing payment quote; a dedicated private checkpoint validates this bounded consumer. Other test contexts retain their guards.
**Tech Stack:** TypeScript, installed Vitest3.2.7, Colyseus0.18.5/schema5.0.32, Nuxt4.5.2, Playwright1.63.0, pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-acquire-design.md

## Global constraints
No packages/admission/push/merge/publish/worktree. Preserve historical dirty originals; commit only exact own applied patch with reverse check. Source validation precedes effects/RNG.

## Review focus
Missing production checkpoint; paid choice after discount; zero-Clue initial availability; source tampering on decline; narrow Trish pool guard. Each is exercised in the engine suite.

## Task 1: Real payment lifecycle
- [x] Add behavioral failing tests in packages/engine/test/silver-key-acquire.test.ts and run from package cwd.
- [x] Add packages/engine/src/silver-key-acquire.ts source/checkpoint validation and use it in shared createTestRerollDecision, execution preflight, ACQUIRE_ASSETS and selected payment dispatch in index.ts. Private clone remains deep; acquisition RNG transaction covers Key consumers.
- [x] Verify focused engine cases, add real two-client owner/restoration/public omission coverage.
- [x] One clean-context final reviewer; reproduce material findings RED then fix.
- [x] Sequential lint/typecheck/test/build; sequential default/Norman/Spell browser configs.
- [x] Review diff, capture exact own index/test dirty deltas, reverse --check, scoped commit, memory.

Self-review: every spec requirement mapped to task1; signatures follow existing quoteCluePayment/consumeCluePayment, countActiveTestSuccesses and testRerollDecisionIsValid. Approved for inline execution.

## Execution ledger
Predecessor idle/completed10068db and memory finalized04:41:53Z before this run. Read AGENTS/CODEX/current payment docs, status/history/diff; inspected installed versions. Initial dirty index/GameRoomTest/lightning doc and foreign untracked docs preserved.

Author viewed actual the_silver_key.webp: once/round optional one-fewer-Clue and independent Other World one-die text. Scope choice: acquire lifecycle first, remaining contexts closed; cost is subsequent integrations before admission.
Initial behavioral RED8/8. GREEN8/8 after source/checkpoint/options/payment implementation; initial intermediate7fail caused keyAcquireDicePool adding undefined optional improvement (NaN); compared existing calculateDicePool default and used ??0. Focused23/23 including Norman. Added physical-Clue mismatch regression post-GREEN; already passed via existing global physical validation, not claimed RED.
Real-room sandbox2fetch failures; permitted retry1pass/1fail: applyEngineState lacked new checkpoint validation. Added exported validator and pre-mutation restoration check, then permitted2/2 including JSON, wrong owner, reconnect, stale/replay, isolation/private omission. Existing GameRoom.ts initially clean; narrow own delta committed normally.

## Interrupted-run recovery — 2026-10-27
Previous implementation chat 01a17baf-0297-7bb2-9f47-b5b79944b46b failed on account usage limit after focused/room tests, before review/commit/memory. Its subsequent scheduled chats failed before work. Confirmed no active predecessor; resumed existing iteration, no new feature scope. Re-read AGENTS/CODEX/spec/plan and inspected status/diff/history, pending files and installed versions (Colyseus0.18.5, Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0). Existing spec/plan approvals retained.
Sole clean-context static reviewer /root/review_acquire: no actionable correctness findings, no edits/tests/servers/secondary reviewer. Existing broader Norman/Trish guard predates scope and remains closed.
Full engine run exposed15 Delivery tests with synthetic round0/missing Key ledger; initialized actual round1/ledger, GREEN25/25 Delivery+Acquire. Permitted full multiplayer exposed13 artificial lobby fixtures lacking production Artifact/round setup. Added test-only explicit setup helper at initial fixture construction; no restoration repair. All-Items transport uses Akachi to avoid unrelated unsupported Trish+Key test interaction. Lucky Case fixture had directly substituted two dice after production roll; now injects authoritative deterministic RNG instead. Synthetic next-round jump explicitly retires private acquisition checkpoint with its test. Targeted real room15/15 GREEN. These are fixture corrections following observed suite failures, not new gameplay fixes or relaxed source validation. No product changes during recovery.
Ruling: preserve inherited applied index/GameRoomTest deltas and extend exact own GameRoomTest patch against saved pre-iteration baseline. Initially-clean fixture files committed normally; historical originals remain excluded. All patches already applied, never apply twice. Both reverse --check pass. Full verification certifies combined dirty workspace, not clean checkout lacking foundations.

Final sequential lint5/5(4cached),typecheck5/5(4cached),permitted test8/8(7cached; server417 fresh20s; engine2940/content176/protocol25 earlier fresh passing),build5/5(4cached),exit0. Serial fresh-server CI=1 permitted Playwright default7/7(41.7s),Norman4/4(24.0s),Spell2/2(20.3s),exit0. Final diff cleanup only trailing EOF blank/fixture indentation; no semantic edits after final suite. Staged whitespace check clean. No packages/config/timeouts/schedules/PR/push/merge/publish changes. Logs .superpowers/silver-key-acquire. Local scoped commit finalized after these checks; actual SHA recorded in automation memory.
Next: integrate remaining shared test consumers with exact test/continuation/source/restoration binding, preserve used round discount. Independent Other World free reroll, co-possession/transport coverage remain before Key admission. Do not repeat completed Acquire Assets, Norman action, Nightmares, Statue or group payment slices.
