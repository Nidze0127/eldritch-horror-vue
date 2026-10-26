# Sword dependency audit implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in the current directory, as authorized by the user.

**Goal:** Establish the complete Sword combat/recovery integration boundary before implementation.

**Architecture:** Documentation-only audit of existing pure engine paths and their authoritative callers. Preserve every gameplay guard and historical applied prerequisite.

**Tech Stack:** Installed Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0, @colyseus/testing 0.18.5, cached pnpm 10.28.0. No framework API changes.

**Spec:** docs/superpowers/specs/2026-10-26-sword-dependency-audit-design.md

## Global constraints

Current branch/directory; no worktree, package, command, push, merge, publication or schedule changes. Only three new documents are in scope. Historical dirty index.ts and GameRoom.test.ts must remain byte-identical and outside the commit. Checks certify the combined workspace, not a clean checkout lacking historical applied patches.

## Review focus

Distinguish an existing raw bonus API from executable Artifact support; identify expanded ambush context after the initial node disappears; account for JSON rerolls/prevention; keep combat-only recovery separate from direct defeat; do not silently broaden independent possession gates.

### Task 1: Audit complete printed ability

**Files:** new docs/architecture/sword-dependencies.md plus this plan and its spec.

**Interfaces:** consumes existing StandardCombatInput item bonus arrays, BoardCombatCheckpoint and encounter queue; produces documentation only.

- [x] Verify predecessor is idle/completed, with commit and memory; inspect instructions, Git status/diff/log, docs and installed versions.
- [x] View actual Sword image and compare canonical text; inspect both combat paths and all acquisition/applicability boundaries.
- [x] Write dependency map and future behavior test matrix. Expected: no claim of implemented Sword support.
- [x] Sole fresh-context reviewer verifies code/image/map; address substantive documentation errors.
- [x] Sequential root lint/typecheck/test/build, actual two-peer test, serial default/Norman/Spell Playwright. Expected: exit 0; record actual caches/failures.
- [x] Verify unchanged dirty source hashes, whitespace and exact three-file scope; commit, memory, orient next full slice.

Self-review/self-approval 2026-10-26: one connected audit task, no shared task interfaces. Execution ledger lives here; Windows-native commands used instead of Unix helper scripts, consistent with earlier runs.

## Execution ledger

Base c4fd9da. Predecessor 01a177fd-721c-7e52-9731-46bdfb209b59 completed and idle, memory finalized. No unfinished iteration found. Historical source hashes: index.ts CD9D2A44E7AA16EE6D6002464BA904F10CE1E19410C713983F7FADB269A5EC59; GameRoom.test.ts 1D1D2D40F8776178D5BFEB2BA487F2099CA6777D0E4A3CA3147870E8C350F3D9. Existing .superpowers and two exec-plan files are foreign and preserved.

Task 1: source inspection complete. Actual Sword front viewed; canonical text matches. No runtime changes and therefore no RED/GREEN implementation cycle claimed. Future test requirements are in the architecture map. Review and final checks pending.

Final review: sole clean-context reviewer /root/review_sword_audit verified the actual image/hash, code and all three documents; no Critical/Important/Minor findings. No tests run by reviewer and no files modified. No second review.

Final: Ruling: future recovery timing/runtime correctness set aside by reviewer — audit explicitly requires a source-backed implementation design and RED/GREEN before admission; cost if wrong is another implementation investigation, no incomplete Sword behavior ships.
Final: Ruling: historical dirty prerequisites set aside by reviewer — retain them byte-identical, certify combined workspace only; cost is no clean-checkout verification guarantee for historical work.
Final: Ruling: verification results set aside by reviewer — author executes and records required checks before commit; no independent test-run guarantee is claimed.

Fresh sequential lint5/5 (1cached), typecheck5/5 (1cached), exit0 each. Full test is running; build/browser verification pending.

Verification progress: initial root test hit one 5000ms image metadata timeout in remaining-card-scans.test.ts (166/167 content). Systematic-debugging: inspected exact test, no gameplay/content edits; identical focused test passed4/4 in749ms, identical root retry passed content167/167 and engine2586/2586 but sandbox server connections failed with fetch failed. Identical permitted root retry passed8/8 tasks (6cached; server395 fresh), protocol23/content167/engine2586 from the successful earlier runs. Real two-peer MonsterDefeatReturn combat/tome2/2 and PallidMask location/OtherWorld2/2 passed in the fresh server run, with reconnect, stale/foreign intent and physical/private state assertions. No test timeout/config/product change.

Sequential build initially failed Nitro mkdir EPERM at .output/server/node_modules/pinia. Identical permitted retry passed5/5 (4cached; web fresh), exit0. This is environment access, no code repair. Default/Norman/Spell configs run strictly serially after completed build; results pending. Logs .superpowers/sword-dependency-audit.

Task 1: complete. Final strict serial permitted browsers: default7/7(48.1s), Norman2/2(24.8s), Spell2/2(58.8s), exit0 each. Final root sequence lint5/5, typecheck5/5, test8/8, build5/5 passed with retries documented above. No gameplay change. Author additionally located existing resources.ts recoverResource and positive encounter recovery event convention; explanatory paragraph added, no new mechanism or runtime claim. No deferred minors.

Both historical source hashes still match the baseline above; no own source delta or patch required. Historical already-applied patches must never be reapplied. Scope is exactly the three new audit documents, with whitespace check before commit; unrelated exec docs/.superpowers remain outside. Checks certify combined dirty workspace. Using finishing-a-development-branch: retain current master branch and directory, authorized local scoped documentation commit only. No dependencies/worktree/PR/push/merge/publish/schedule change.

Next: complete Sword implementation spec/plan and RED/GREEN using docs/architecture/sword-dependencies.md. Settle local simultaneous defeat/recovery timing first, then implement both board and named ambush bonuses/recovery with serialized source context; reuse existing Item dice/recovery/physical acquisition rather than repeat this audit. Existing unsupported possession/Monster/ruling boundaries remain local.
