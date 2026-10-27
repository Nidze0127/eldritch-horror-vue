# Silver Key Norman runtime Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in the existing directory and branch. No worktree or parallel implementation.

**Goal:** Execute an optional source-bound Silver Key discount in Norman's real action.
**Architecture:** Extend the existing private quote/consume boundary; keep physical source/round validation in silver-key.ts and action ownership in the existing dispatcher. Keep acquisition closed.
**Tech Stack:** Installed Colyseus 0.18.5, Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0; cached pnpm 10.28.0. No packages.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-norman-design.md and settled payment contract.

## Global Constraints

- Server owns outcomes; no public private ledger or token IDs.
- Preserve dirty foundations; only exact own already-applied index patch is committed.
- No supportedArtifact admission, new schedules, push, publish, merge or worktree.
- One final reviewer; no other delegation. Self-review/self-approval authorized by automation.

## Review Focus

Stale source after quote; missing production usage; zero physical payment conservation; round/clone preservation; failed RNG rolls back both abilities. Tests below cover each; inspect all independent callers to ensure new modes are not offered accidentally.

### Task 1: source-bound action runtime

Files: new silver-key.ts and silver-key-norman.test.ts; change clue-payment.ts, norman-action.ts, protocol index/tests, content artifacts/test, existing UI panel, clean NormanAction room tests; dirty engine index only own patch. New architecture status doc.

Interfaces: quoteCluePayment/consumeCluePayment retain existing boolean return and ordinary semantics; modes add silver-key and silver-key-norman. Private silverKey holds schemaVersion=1, round, optional discountUsedRound. Source tuple is private quote data. Event ARTIFACT_CLUE_DISCOUNT_USED contains literal source ID and actual/nominal integer costs. No network quote.

- [x] Write behavioral action/protocol tests for four prices, source/usage rejection, rollback, JSON/round and quote substitution; run package-cwd Vitest. Expected new discounted actions fail before runtime exists.
- [x] Add exact descriptor and strict source/round helper; integrate modes, actual event costs, action command and private setup/clone/reset. Implement checkbox. Expected focused tests green; ordinary suites unchanged.
- [x] Add actual two-client room coverage using unique physical Key moved from deck, both prices, private restore, ownership/malformed input/public omission. Expected room tests pass with loopback permission.
- [x] Review full own delta with one fresh-context reviewer. Reproduce material findings RED then fix. Expected no unresolved material findings.
- [x] Run sequential cached pnpm lint, typecheck, test, build; then serial fresh-server Playwright default, Norman, Spell. Expected all exit 0; diagnose genuine failures before changes.
- [x] Record source patch, reverse --check, inspect staged diff, scoped commit own files. Expected historical originals excluded and no secrets. Update memory after commit, identify remaining cross-caller implementation.

## Execution ledger

Pre-flight: Task 1 owns source/payment/action/transport integration; no cross-task interfaces. Self-reviewed design and plan approved before implementation. Historical index baseline saved in .superpowers/silver-key-norman; other dirty files remain untouched. Scope ruling: implement the first real Key payment now without acquisition; cost if wrong is additional later integration work, never a partially admitted card.


Task 1: complete; verification below passed on the final product/test source. Scoped files and exact own source patch are committed together with this ledger.

- Behavioral RED: 8/19 action tests failed before implementation (discount affordability, ledger clone, other-investigator field rejection); protocol 1/1 and content 1/1 failed for missing intent/descriptor. Fixture diagnosis during GREEN: normanState starts at turn 0; explicitly use production round 1 for Key validation. Initial compile revealed widened literal Artifact event type; retain the event object literal with `as const`. No rule change or weakened validation. Supplementary quote/round regressions pass; no fabricated RED claim for already-passing tests.
- GREEN: 22/22 new engine cases; 125/125 related Norman/payment cases; protocol/content 1/1 each. Actual two-client room suite 5/5, including both discounted prices and malformed/wrong-actor rejection, restored usage, public omission and room isolation. Initial mistaken Vitest invocation for server corrected to its installed Mocha/tsx runner; sandbox room attempts failed `fetch failed`, identical permitted-loopback Mocha command passed. No product repair for environment failures.
- Sole clean-context reviewer `/root/review_silver_key_norman`: no material findings or deferred minors. Reviewer visually checked actual scan; no edits, tests, builds, servers or secondary reviewers. Final: Ruling: reviewer did not grade historical foundations/full card/deferred caller integration or pending verification — author separately checked dirty baseline and actual command evidence; acquisition remains closed and future capabilities are explicitly unimplemented. Cost if wrong: combined workspace may still rely on uncommitted prerequisites, which is reported rather than represented as a clean-checkout result.
- Strict final sequence: pnpm lint 5/5 (0 cached); typecheck 5/5 (3 cached); permitted-loopback pnpm test 8/8 (0 cached), engine 2863, content 176, protocol 25, server 409; build 5/5 (3 cached). Then fresh-server CI=1 Playwright strictly serial: default 7/7 (32.7s), Norman 4/4 (23.3s), Spell 2/2 (19.8s). All exit 0. No package, timeout, browser config or production server change. Logs: .superpowers/silver-key-norman.
- Historical GameRoom.test.ts SHA256 8BA6F24865586DEBBAFB7EA5FBD70F7CA674B21BF859CA752A15FEF3DC32B9C0 and lightning-gun-dependencies.md 5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged/excluded. Initially dirty index baseline SHA256 1B5BACE2E0E97190E541F87D7B8D8DB9176D109D92E07B6AE24011B5D82E6364 saved before editing; only exact own already-applied delta is docs/superpowers/patches/2026-10-27-silver-key-norman-index.patch. Reverse --check passes. NEVER reapply. Other foreign scratch/exec docs preserved. Full checks certify combined dirty workspace, not a clean checkout lacking historical/own applied source patches.
- Windows execution used the written task ledger and absolute cached pnpm shim inline; no worktree or implementation delegation. Branch retained with scoped local commit as already authorized. No push, merge, PR, publish or automation change.

Next: extend this actual Key source/round/payment implementation into remaining shared rerolls, Statue, Nightmares and All For Nothing owner consent, plus independent Other World test usage/bindings. Do not repeat the audit, contract, ordinary extraction or Norman slice. The Key remains acquisition-unsupported until every settled-contract caller and boundary is complete; Artifacts 11/14, Mythos 28/51, Cthulhu 24/24 and readiness unchanged.
