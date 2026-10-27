# Clue payment review coverage implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline in the current branch/directory. Exactly one final fresh-context reviewer.

**Goal:** close outstanding test coverage findings before Silver Key runtime changes.

**Architecture:** tests exercise existing authoritative commands and internal quote/consume; production remains unchanged.

**Tech Stack:** installed Vitest3.2.7, Colyseus0.18.5/schema5.0.32, Nuxt4.5.2, Playwright1.63.0; cached pnpm10.28.0.

**Spec:** docs/superpowers/specs/2026-10-27-clue-payment-review-coverage-design.md

## Global constraints

No support-count changes, new packages, production edits, worktree, push/merge/publish or schedule edits. Preserve historical dirty source/docs; never reapply old patches. Commit only this iteration's initially-clean/new files. User authorizes self-review/self-approval and current-directory execution.

## Review focus

All five physical-zone names are independently covered; count-change fixture remains conserved/affordable; ordinary and Norman modes both reject stale quotes; one physical content object is used for every transition; finalization does not silently pay again. Each is covered below.

## Task 1 — outstanding coverage

Files: packages/engine/test/{reroll-clue-payment,clue-payment,artifact-action,condition-lifecycle,engine}.test.ts.

- [x] Add five no-catalog sole-empty-zone cases to reroll-clue-payment; assert error/input/RNG behavior.
- [x] Add valid increased-holdings stale-quote cases for clues and norman; prove fresh quote is affordable, old quote rejects without mutation.
- [x] Use physical content throughout the three previously repaired success fixtures, including Tome begin/optional finalization, Condition initial/decline and acquisition initial/invalid/decline. Retain exact physical assertions and add missing Tome discard/remaining-action assertions.
- [x] Run these five files plus existing Norman/research paid fixtures from package cwd. Existing behavior may pass immediately; no invented RED or production changes for test-only work.

## Task 2 — review and completion

- [x] One independent fresh-context read-only reviewer, fix substantive findings with honest failing evidence where applicable.
- [x] Sequential root pnpm lint, typecheck, test, build; full server suite supplies real multiplayer acceptance. Serial fresh-server default/Norman/Spell Playwright.
- [x] Verify foreign hashes/diff/whitespace; update status and ledger; scoped local commit then memory with run time and next orientation.

## Execution ledger

Preflight: predecessor 01a17b2e-c8e6-7960-99ab-4dfc30d1761b failed usage limit before changes; earlier post-2b62e07 run also failed before edits, no active iteration. HEAD2b62e07. Historical hashes: index1B5BACE2E0E97190E541F87D7B8D8DB9176D109D92E07B6AE24011B5D82E6364; GameRoomTest8BA6F24865586DEBBAFB7EA5FBD70F7CA674B21BF859CA752A15FEF3DC32B9C0; lightning-doc5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57. Foreign scratch/two exec docs excluded. Installed versions inspected from package manifests. AGENTS/CODEX/current payment docs/settled Key contract reviewed.

Ruling: close explicit deferred findings as test-only prerequisite rather than another payment refactor — changing runtime modes is easier to assess against consistent fixtures; cost if wrong is delayed Key delivery. Key runtime remains the next feature and this iteration claims none. Spec/plan self-reviewed and self-approved; no intermediate questions per user's instruction. Logs .superpowers/clue-payment-review-coverage.

Task1: seven files/191 tests passed on existing production code, including seven newly parameterized cases. No behavioral RED or production fix claimed. Valid-gain tests explicitly quote again and consume the fresh quote, establishing affordability/conservation rather than an invalid-inventory rejection. Initially used package-relative PATH for pnpm, invoking the known hanging global launcher; stopped that session and reran via absolute cached .superpowers/pnpm.cmd with absolute PATH, exit0. No packages or configuration changed.

Sole fresh-context reviewer /root/review_payment_coverage, read-only, no tests/builds/edits: no Critical/Important; Minor missing exact acquisition post-finalization held/discard assertions. Added both assertions, no production change or fabricated failing defect. No deferred findings. Rulings: historical foundations and full Key feature remain outside this test-only review; author independently checks hashes/scope and runs all verification. Cost if wrong is overstated runtime coverage, avoided by explicit unchanged support status. Final sequential lint5/5(3cached) and typecheck5/5(3cached) passed after the review assertion additions; full test is running.

Verification: initial sandbox full test7/8 tasks, engine2841fresh passed; server105pass/302 MatchMakeError fetch-failed from restricted loopback. Identical permitted-loopback retry8/8 tasks(7cached), server407fresh20s passed, content175/protocol24cached. Then build5/5(4cached), exit0. No production/config/timeout repair. Full server suite includes actual room owner/payment/reconnect scenarios. Root Turbo uses package Vitest cwd and excludes .superpowers archives. Serial fresh-server Playwright follows with CI=1; no shared Nuxt work overlaps.

Completion evidence: strictly serial permitted fresh-server Playwright default7/7(48.3s), Norman2/2(17.3s), Spell2/2(19.7s), all exit0. Final diff/whitespace clean for own files; all three historical dirty hashes remain byte-identical. Only five initially-clean tests, one initially-clean status doc and two own new spec/plan documents enter the scoped commit. No edits to historical dirty originals, no own source patch needed, never reapply historical patches. Foreign scratch/two exec docs preserved. Full checks concern the combined dirty workspace, not clean checkout without prerequisites.

Finishing-a-development-branch follows standing current-branch scoped-local-commit authorization; no integration menu/worktree/PR/push/merge/publish/schedule change. Memory records actual resulting commit/time after Git returns. Next iteration: implement Silver Key source/round usage and actual discount/reroll/consent lifecycles from settled ed20007 contract; do not repeat these now-closed review coverage findings, ordinary extraction or paid-reroll repair. Support counts/readiness unchanged, no runtime behavior implemented here.
