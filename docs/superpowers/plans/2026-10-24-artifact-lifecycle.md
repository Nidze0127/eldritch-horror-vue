# Live Artifact lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current checkout, as explicitly authorized.

**Goal:** Complete physical Artifact discard/search/recycle and General08/12 mixed Item choices.
**Architecture:** One pure lifecycle helper owns physical inventory/recycle; existing acquisition handlers retain printed effects and atomic clones. Public pile roundtrips through existing Schema.
**Tech Stack:** TypeScript; installed Colyseus0.18.5 / Schema5.0.32; Vitest3.2.7; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-artifact-lifecycle-design.md

## Global Constraints
No new packages; engine pure; server authoritative; hidden deck private; no push/merge/publish/worktree/schedule changes. Existing dirty index.ts and GameRoom.test.ts foundations excluded from commit.

## Review Focus
Direct discard Statue search versus recycled deck source; restored mixed choice foreign/stale identity; malformed supply and shuffle rollback; defeated holdings unavailable; same-round reacquisition cannot refresh abilities. Tests below cover each.

### Task 1: physical lifecycle and mixed encounter domain
Files: new engine artifact-lifecycle helper/test, existing index.ts, statue.ts, encounter-assets.ts, spell-test-assets.ts.
- [x] Add failing integration tests for deck/discard gains, immediate recycle, source-sensitive Statue reward, corruption/rollback, mixed General08/12 owner choice and ledgers.
- [x] Run cached pnpm from engine cwd; confirm intended RED.
- [x] Implement `artifactPhysicalIds`, `artifactSupplyIsValid`, `recycleArtifacts` shared pure helpers; integrate source-sensitive existing named gain and Puzzle Box; add optional public pile/reset/copy; mix only trait-wide mandatory selection with proper physical destination.
- [x] Update every listed identity caller and superseded conservative tests; run focused engine suites GREEN.

### Task 2: live projection and validation
Files: server Schema/GameRoom.ts, new live test and registration patch.
- [x] Add two-peer failing public discard/hidden deck/restored owner/reconnect test.
- [x] Roundtrip public discard through Schema and engine conversion; map Artifact traits with canonical content.
- [x] Run actual room and focused tests GREEN.

### Finalization
- [x] Independent fresh-context reviewer, important findings reproduced RED then repaired GREEN (no important findings).
- [x] Sequential lint, typecheck, package-cwd test via turbo, build, real multiplayer, default/Norman/Spell Playwright.
- [x] Review diff, capture exact own dirty-file patches and verify reverse --check; update architecture/ledger and scoped commit; orient next iteration.

Self-review: all source/caller contract requirements mapped to tasks; self-approved under automation authorization.

## Execution ledger
Baseline09ca632. Dirty index/GameRoom.test baselines saved under .superpowers/artifact-lifecycle. No unfinished prior iteration or concurrent active chat found. Explicit user execution/approval overrides skill confirmation/worktree defaults. Retain logs for provenance.

### Implementation and recovered execution evidence

The iteration was interrupted after implementation and initial gates; resumed in the next automation invocation without restarting the design or duplicating source changes. Saved baseline comparisons isolate38 additions/18 removals in index.ts and2 registration lines in GameRoom.test.ts. Both exact zero-context patches are already applied; NEVER apply them twice. Their uncommitted prerequisite foundations remain outside this commit. Checks validate the combined workspace rather than a clean checkout without those prerequisites.

Initial engine RED:10 failed/6 passed (expected unsupported encounter/missing lifecycle behavior), `.superpowers/artifact-lifecycle/red.log`; later focused GREEN147/147 in8 files, `focused3.log`. Live room RED rejected encounter as unsupported, `room-red-loopback.log`; GREEN1/1, `room-green.log`. Initial non-loopback attempts could not establish local test connections. Restored choices, source-sensitive Statue gain, malformed supply/shuffle rollback, defeated holdings and round ledgers covered by25 new lifecycle cases. No new dependencies or broader rules admitted.

Final independent reviewer `review_lifecycle`, clean context, read source and saved baseline deltas: no important findings; independently ran89 engine files/2023 tests successfully. Its stale contract status finding was corrected in documentation; no product fix required. No server/browser interference from reviewer.

Resume gates executed sequentially with cached pnpm10.28.0: lint5/5, typecheck5/5, test8/8 (engine2023/content166/protocol22/server344), build5/5. Matching Turbo caches reused; build server fresh. Separate actual two-peer reconnect room1/1 passed with permitted loopback, `resume-room.log`. Default Playwright7/7 passed with permitted loopback, `resume-playwright-loopback.log`; initial sandbox run stalled before tests and was stopped. An early Norman process was interrupted while prior default process cleanup remained pending; final Norman rerun starts after default exit0. Use only `resume-norman-final.log` for final Norman evidence. Wrong relative launcher from server cwd failed before tests; corrected absolute launcher used for real room pass. These are harness execution corrections, no product workarounds.

Next candidate: inspect actual General03 City and canonical parser/reward support for the documented unsupported Asset reward before designing a complete slice. Do not repeat Artifact lifecycle, General08/12 or Cthulhu24/24. Unsupported Other World and broader possession/devouring/awakening remain separate.

Final browser results: default7/7, Norman2/2, Spell2/2; all processes exited0 before completion. Both stored patches pass `git apply --reverse --check --unidiff-zero`. Final diff reviewed; only listed iteration files staged, dirty index.ts/GameRoom.test.ts and `.superpowers` excluded. Finishing-a-development-branch follows the user's already chosen local scoped commit, with no merge/push/publish or schedule modification. No deferred review findings or rule deviations.
