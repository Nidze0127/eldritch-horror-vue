# Blood Flows Prevention Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** support printed Bandages before Blood Flows ordinary Health loss.
**Architecture:** private caller-bound bloodFlowsLoss reuses MythosLossCheckpoint and owner-only generic reaction; Monster discard precedes the checkpoint and never repeats.
**Tech Stack:** TypeScript5.9.3, Vitest3.2.7, Colyseus0.18.5, cached pnpm10.28.0; no dependencies.
**Spec:** docs/superpowers/specs/2026-10-24-blood-prevention-design.md

## Global Constraints
Current branch/directory; no worktree/push/merge/publish/schedule changes. Preserve dirty originals with exact own already-applied patches. Statue unsupported, Cthulhu23/24. Existing awakening guard retained.

## Review Focus
- Physical Monster return/shuffle happens once before restored reaction.
- Full toughness ignores existing Monster damage and uses living investigator count.
- Moved/missing/duplicate/substituted Item rejects even on decline.
- Loss is cleared before lethal defeat continuation.
- Private state cloning retains checkpoint and prevents recipient substitution.

## Task1 Engine
Files: dirty packages/engine/src/index.ts; new packages/engine/test/blood-prevention.test.ts.
Interfaces: private bloodFlowsLoss?: MythosLossCheckpoint & original Monster/toughness/count binding; continueBloodFlows(state,content,context?) -> CommandResult.
- [x] Write/run failing tests for full/one/decline, privacy/ownership, JSON/binding, lethal rescue/defeat, remote/inactive holders, no eligible Monster, set-aside and original toughness.
- [x] Add checkpoint at existing post-discard step, manual private clone, validation and generic prevention dispatch; finish/defeat once.
- [x] Run focused new and previous Mythos/prevention suites, expected all pass.

## Task2 Delivery
Files: new apps/server/test/BloodPrevention.test.ts, dirty GameRoom.test.ts registration; new architecture status, own patches and shared status edit.
- [x] Real two-peer accept/decline, private projection, JSON/reconnect, Monster return once and stale rejection.
- [x] One fresh independent reviewer, reproduce important findings RED/GREEN.
- [x] Sequential pnpm lint/typecheck/test/build; Playwright default/Norman/Spell. Review exact own diff and reverse checks; scoped local commit.

## Ledger
BASE1a1b287. Prior Torn iteration complete. Spec/plan self-reviewed and self-approved. Baselines saved in .superpowers/blood-prevention. Ruling: finish demonstrated remaining Mythos Item omission before larger combat split; no claim of Statue readiness. Retain baselines/logs as patch prerequisites.

Task1: RED14/19 then GREEN98/98. Added shuffle-once and zero-loss regressions; initial added shuffle test omitted its deterministic shuffle index (fixture error, supplied0). Focused115/115 follows. Task2 real room2/2 after sandbox fetch-failed and permitted loopback retry; no code repair. Own patches reverse --check pass. Independent review and full checks pending.

Independent final reviewer /root/review_blood_prevention: read-only clean context, actual three fronts viewed; no actionable findings, focused100/100 and both reverse checks. Set-aside scope accepted: foreign dirty foundations remain outside review/commit, combat/Artifact readiness deliberately closed and existing awakening restriction retained (no new rule claim). No deferred minor findings.
Sequential lint5/5 and typecheck5/5; initial sandbox test failed on local fetch, identical permitted loopback retry test8/8 (engine1838/content166/protocol22, server328), build5/5 (4 cached). Root Turbo invokes package-local Vitest, not root Vitest. Default browser7/7 and Norman2/2 passed; Spell2/2 passed. No product changes after independent review.

Task1 complete: focused115/115. Task2 complete: room2/2, independent clean review, all four sequential baseline checks and default/Norman/Spell7/2/2. Exact own patches reverse --check and staged diff --check pass. Finishing-a-development-branch: retain current branch per explicit user mandate; no merge/push/publish/schedule change. Own sources remain already applied outside commit because foundations were dirty. Preserve local baseline/logs for exact patch provenance.

Next: all documented Mythos direct-loss callers now use their scoped Item reaction; do not repeat them. Inspect standard board combat exact Monster binding and staged Will/Horror before Strength RNG, then design the complete live Whiskey/Bandages continuation with JSON/defeat/physical conservation. Artifact encounter support and both acquisition on-gain hooks remain separate prerequisites before Statue/Cthulhu3 admission.
