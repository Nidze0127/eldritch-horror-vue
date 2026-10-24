# Named Artifact Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in this branch.

**Goal:** Shuffle the physical Artifact supply after an actual named search.
**Architecture:** Pure preflight and context-driven transaction; preserve all support guards.
**Tech Stack:** TypeScript, Vitest3.2.7, Colyseus0.18.5, pnpm10.28.0; existing dependencies only.
**Spec:** docs/superpowers/specs/2026-10-24-artifact-search-design.md

## Global Constraints
No new packages, commands, protocol fields or Artifact support IDs. No push, merge, publishing or schedule change. Existing untracked .superpowers stays outside commits; tracked source is clean at baseline091b21e.

## Review Focus
- Offers/refusals must consume no Artifact shuffle randomness.
- A missing unique Artifact still requires post-search shuffle.
- Bad RNG must not partially pay a Pact or collect a Clue.
- Restored decisions must revalidate conservation and ownership.
- Random Puzzle Box draws must retain top-draw behavior.

## Task1 — engine
- [x] Add direct and Research regression tests; run package-cwd Vitest and observe RED.
- [x] In packages/engine/src/index.ts extract pure validation, add optional EngineContext to gainNamedArtifact; after search validate and copy shuffled remaining IDs. Return no-event success on unavailability. Pass context only from effect execution; use pure validator for optional preflight.
- [x] Update existing direct-grant fixtures to provide shuffle context and assert unavailable no-event success. Run focused Artifact/Research/Puzzle Box tests.

## Task2 — multiplayer and finish
- [x] Add real room regression in apps/server/test/ArtifactSearch.test.ts, register in GameRoom.test.ts; prove two clients, restored owner-only optional choice and private supply conservation.
- [x] One fresh-context reviewer, reproduce material findings with RED tests and fix.
- [x] Sequential pnpm lint/typecheck/test/build; sequential default/Norman/Spell Playwright. Inspect diff, update status/docs, scoped commit, record memory.

## Approval and execution ledger
Self-review: requirements mapped to both tasks; signatures and expected behavior agree with spec. Self-approved under explicit user authority. Using executing-plans, systematic-debugging and test-driven-development. No unfinished tracked iteration found. Prior dirty foundations now committed in6c393f7/75d7a6e/091b21e, so new exact source deltas can be committed normally. Installed Colyseus differs from previous run notes:0.18.5; use existing APIs only.

- Direct RED7/11; Research initial fixture lacked held-Clue pools/token RNG, corrected before confirmed semantic RED3/4 (no search shuffle/rollback). GREEN133/133 across six focused suites before final restored-supply test; fresh reviewer71/71 across focused subset including that test, no findings. Reviewer independently reverse-checked both own patches.
- Real-room2/2 after loopback escalation. Initial room fixture lacked initialized Spell inventory; corrected fixture only. Guest rejection, JSON offer restore, actual search one shuffle, held-elsewhere no reward, physical Clue/Pact, hidden order all pass.
- Concurrent Ruby changes appeared after baseline read. Saved ONLY own already-applied shared index/GameRoom-test deltas as patches; reverse --check passes. The first patch-generation draft accidentally included a Clue-handler context replacement; removed that extra patch hunk (product source was unchanged). Shared foundations and unrelated new Ruby files stay out of the commit.
- Sequential lint5/5, typecheck5/5, test8/8 (engine1725/content166/protocol22/server314) pass against combined workspace. Build attempt4/5 failed because another Nuxt build concurrently rewrote generated server/styles.mjs and .output. Other iteration build completed successfully, so wait for its shared Nuxt browser sequence before retrying; no product workaround.

- Build retry returned all-cached success but replayed a conflicting build log; therefore forced a fresh `pnpm build --force`:5/5 successful,0 cached. No product edits after review. Default Playwright7/7 and Norman2/2 passed in own runs after the other iteration released Nuxt. Spell2/2 also passed in its own subsequent run.
- Parallel Ruby work committed3e489a0, including its own already-applied shared-source patches. It does not include this iteration's changes. Next candidate: scan-verify and implement Cthulhu8 Sea using complete Ruby ability plus named post-search shuffle; keep held-Artifact applicability guards. Statue remains separately blocked by on-gain5 Clues and once-round prevention.

- Final checks complete: lint5/5, typecheck5/5, test8/8, fresh forced build5/5, dedicated room2/2, default/Norman/Spell Playwright7/2/2. Own patches reverse --check and git diff --check pass. No material reviewer findings or rule-scope deviation. Scoped commit uses clean owned tests/docs and new files only, plus exact already-applied shared-source patches; shared source stays outside commit. No push/merge/publication/schedule change.
- Commit a3f7e84 recorded the iteration. The staged whitespace check reported a unified-patch blank context line and an extra test EOF blank; source behavior was unaffected. Normalized these two text-only details, rechecked both patch reversals and final diff, and record a separate scoped cleanup commit rather than rewriting history.
- Correction to cleanup record: stripping the required unified-diff context marker made the patch corrupt; restored its standard context marker immediately. Both reverse --check commands now pass. The remaining whitespace diagnostic is solely this required blank context line inside a stored patch artifact, not product source. Preserve valid patch syntax rather than suppressing the diagnostic. No product code changed after full verification.
