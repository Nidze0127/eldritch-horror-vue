# Board combat Artifact implementation plan

Spec: docs/superpowers/specs/2026-10-24-board-artifacts-design.md
Execution: inline current branch; preserve dirty originals; exact already-applied own zero-context patch only. No worktree/push/merge/publish/schedule changes.

Task 1: RED engine regression tests against live FIGHT_MONSTER, unsupported IDs/catalog/physical copies, restored Horror/Strength decisions; GREEN minimal existing validator reuse. Expected focused suite passes.
Task 2: real room regression using existing board prevention flow with canonical held Ruby and a separate restored unsupported decline test; independent fresh-context final reviewer; sequential lint/typecheck/test/build/default/Norman/Spell. Expected all pass. Capture own patch, reverse --check --unidiff-zero, scoped local commit.

Ledger: BASE fc6ba95. Existing index.ts and GameRoom.test.ts dirty; .superpowers untracked. Previous iterations complete. Dependency versions: cached pnpm10.28.0; engine Vitest3.2.7/TS5.9.3, server Colyseus0.18.5 per installed modules. Pre-flight: room test consumes engine guard; no new interface. Self-reviewed/self-approved. Windows manual ledger used instead of shell task helpers, retains exact baseline for provenance.

Task 1 complete: RED12/13 (ignored unsupported/duplicate/malformed held Artifacts; restored declines reached dice or continued); minimal one-line reuse GREEN51/51 (new13, board21, held-Ruby17). No new primitive or package.
Task 2: real room3/3, exact held Ruby retained through private colleague choice, JSON and actual socket reconnect; restored unsupported decline rejects INVALID_COMBAT before Strength RNG with identical state. Initial sandbox fetch failed, permitted loopback retry passed unchanged. Independent fresh-context reviewer /root/review_board_artifacts no actionable findings, independently51/51 and reverse patch check.
Sequential final lint5/5/typecheck5/5/test8/8 (engine1889,content166,protocol22,server333;5 cached tasks),build5/5(4 cached). Browser configs still pending. All source edits finished before final review/checks. Exact own zero-context index patch reverse check passes; GameRoom.test.ts prior dirty foundation unchanged. Checks validate combined workspace.
Ruling: retain manual Windows ledger/baseline instead of shell task scripts and workspace deletion to preserve exact own-patch provenance. Existing explicit user authorization selects scoped local commit on same branch; no integration menu, worktree, push, merge, publish or schedule change.

Task 2 complete: sequential default/Norman/Spell Playwright7/2/2; all commands exit0. Documentation now records the newly closed board combat boundary; no gameplay changes after review. Final diff checked, own reverse --check --unidiff-zero passes. Integration: authorized scoped commit containing new test/docs, clean prior room-test delta and ONLY already-applied own index patch, preserving both dirty originals. No deferred reviewer findings. Next: assess remaining ordinary-loss/colleague Artifact applicability before complete Statue prevention and both physical on-gain hooks; Cthulhu23/24 unchanged.
