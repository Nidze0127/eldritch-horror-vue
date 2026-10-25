# Agency purchase guard implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox syntax.

**Goal:** Reject unsupported Agency purchases before any purchase side effects.
**Architecture:** Shared public-command boundary guard; existing failure/ownership/transaction mechanisms.
**Tech Stack:** TypeScript, installed Vitest3.2.7, Colyseus0.18.5, Playwright1.63.0, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-25-agency-purchase-guard-design.md

## Global Constraints
Keep server authority, hidden supply and historical dirty files. No dependencies, worktree, push/merge/publish or schedule change. Save only own already-applied source patches, reverse-check them. Checks cover combined workspace.

## Review Focus
- Agency first/last in mixed selections: reject whole purchase.
- Bank Loan: no Condition draw or other RNG on failure.
- JSON/reconnect: same decision remains actionable.
- Guest: no ownership bypass or private options.
- Retry/zero-purchase discard: supported actions remain usable.

### Task 1: public-command regression and guard
Files: new packages/engine/test/agency-purchase-guard.test.ts; own delta to packages/engine/src/index.ts.
Interface: executeCommand(state, owner, RESOLVE_DECISION, content, context) returns existing ASSET_CONTENT_MISSING failure for Agency.
- [x] Add public ACQUIRE_ASSETS setup and direct/mixed/loan/order regressions; assert failure, unchanged state, no context calls, JSON and supported retry/discard behavior.
- [x] Run from engine cwd; observe missing rejection RED.
- [x] Add shared rejection before preflight/Bank Loan/Reserve/paid queue; focused GREEN.

### Task 2: multiplayer regression
Files: new apps/server/test/AgencyPurchaseGuard.test.ts and own GameRoom.test.ts registration delta.
- [x] Two live peers, direct/mixed loan choices after JSON and reconnect; assert ownership, private offers, unchanged engine state and supported retry. Run real-room tests.

### Task 3: independent review and verification
- [x] One fresh-context reviewer reads spec/source/tests; material findings RED then fix.
- [x] Sequential lint/typecheck/test/build, default/Norman/Spell Playwright; no Nuxt overlap.
- [x] Update architecture docs and ledger, capture exact own applied patches and reverse-check; inspect/stage own files and scoped commit.

Self-review: each contract maps to Task1/2; existing failure type needs no protocol changes. Self-approved per user instruction.

## Execution ledger
BASE c2adb6f. No unfinished approved work in previous ledger/memory. Original dirty source bytes copied into .superpowers/agency-purchase-guard before edits. User explicitly overrides worktree/interactive approvals; final scoped commit only. Root cause: direct and mixed fallback retain every unrecognized Asset; shared purchase boundary lacks admission check for the known unsupported Service. Guard here prevents earlier Bank Loan RNG, unlike queue-only rejection.

Task1 complete: initial fixture errors (missing city type and deterministic IDs) corrected before meaningful RED. Final RED6/8 proves inert success and RNG-priority error; GREEN8/8, focused50/50. No product changes beyond the one shared admission guard. Task2 complete: real room2/2 after sandbox fetch-failed, identical permitted localhost retry. JSON/reconnect, guest privacy/ownership, exact state/version unchanged on rejection, zero Loan draws, supported retry publicly synchronized.
Ruling: retain scratch/logs rather than skill workspace deletion, matching repository automation audit trail; final commit includes own exact applied patches rather than dirty originals, per explicit user rule. Initial test write used incorrect cwd and global launcher; aborted immediately, no product file changed. Subsequent tests exclusively cached pnpm10.28.0. No unresolved failures.

Independent final fresh-context reviewer: no substantive findings, own engine8/8 and both reverse --check --unidiff-zero checks passed; reviewed shared guard ordering, two-client tests and docs. No files changed by reviewer, no deferred material/minor findings.

Verification so far, sequential: lint5/5 (3 cached), typecheck5/5 (3 cached), test8/8 (5 cached; engine2165 and server356 fresh, content166/protocol23 cached), build5/5 (4 cached). Default Playwright7/7, Norman2/2. Spell2/2 passed. Existing Turbo no-output declarations and SDK/color warnings are unchanged; no failing checks. No Nuxt overlap.

Task3 complete: all approved tasks and checks passed, including Spell2/2. Final independent review clean. Own source diffs against exact pre-iteration copies are1 added engine line and2 added test-registration lines; both own applied patches reverse-check successfully. Historical foundations stay outside the commit. Integration: finishing-a-development-branch, retaining current branch/current directory and making only the already-authorized scoped local commit; no menu needed because user forbids push/merge/publish and explicitly authorizes scoped commits. Schedule unchanged. Next iteration: actual Monster rule-back evidence and complete Agency damage/defeat reaction slice; no unused Wraith primitive or unsupported seventh-Service/General12 claim.
