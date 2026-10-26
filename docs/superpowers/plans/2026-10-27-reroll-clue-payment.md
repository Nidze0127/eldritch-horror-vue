# Conserved shared reroll payment plan

Spec: docs/superpowers/specs/2026-10-27-reroll-clue-payment-design.md
Baseline fa6abb1. Self-reviewed/self-approved. Execute inline on current branch without worktree, per user. No parallel implementation. One independent clean-context reviewer at end.

## Task 1 — live reroll integration

Files: dirty packages/engine/src/index.ts (save own exact delta only); new packages/engine/test/reroll-clue-payment.test.ts; initially clean clue-payment helper only if necessary.

Interface: existing quoteCluePayment/consumeCluePayment, nominal1/mode clues, no new public API. Test via executeCommand RESOLVE_DECISION, not helper mocks.

- [x] Read instructions, memory, prior chat, Git status/diff/history, relevant payment/contract docs and installed versions (Colyseus0.18.5/schema5.0.32, Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0).
- [x] Brainstorm, spec, self-review and self-approval; use writing-plans and executing-plans/TDD inline.
- [x] Add physical pending-reroll regressions and observe RED from accepted corrupt payments, before production edits.
- [x] Reuse quote/consume for selected ordinary payment with strictly bounded legacy exception; GREEN focused payment/reroll tests.
- [x] Capture exact own already-applied index patch and verify reverse --check; preserve original dirty foundations.

## Task 2 — review, verification, completion

Review focus: no physical-catalog bypass via removed pool; no legacy exception if any Clue zone survives; original snapshot and next die unchanged on rejection; no changes to losses/transfer/discard or unsupported abilities. Inspect existing successful paid test cases for conservation compatibility.

- [x] Exactly one read-only fresh-context reviewer; reproduce substantive findings RED, fix GREEN; ledger rulings/minors.
- [x] Strictly sequential pnpm lint, typecheck, test, build; actual room tests in package cwd; serial default/Norman/Spell Playwright.
- [x] Check own diff/whitespace and foreign hashes; scoped local commit, memory and next orientation. No push/merge/publish/schedule change.

## Execution ledger

Pre-flight: Task2 reviews/verifies Task1 executeCommand contract; no competing interface. Historical dirty index/GameRoomTest/lightning-doc hashes match memory; foreign scratch/two exec docs excluded. Logs use .superpowers/reroll-clue-payment. Native PowerShell steps replace shell-specific workspace scripts; this tracked ledger is authoritative.

Ruling: choose a concrete current paid-reroll conservation defect before full Key source modes — selected payment still bypasses the completed helper; all new code immediately serves executable gameplay. Cost if wrong: another migration step before Key, with no unsupported card admitted. User authorizes self-approval, current directory and one final reviewer, superseding skill approval/worktree/menu defaults.

Task1 complete: behavioral RED8/12: selected ordinary rerolls accepted missing reserve token/zone, duplicate/foreign held token, count mismatch, duplicate canonical definitions and either half of catalog/physical state. Missing held zone already rejected. Reused live quote/consume; no new helper or RNG wrapper. First full engine run exposed5 previously-invalid successful fixtures across Tome/Condition/Research/acquisition; Norman's focused run exposed2 more in same family. Systematic debugging traced each to absent catalogs or duplicated physical IDs. Corrected fixtures rather than weaken payment. Cthulhu fixture now has4 distinct canonical tokens, two board/two reserve; held reroll moves one from reserve and preserves another for printed reward. Focused181/181 plus normal/Blessed/Cursed/replay regression15/15. These extra success tests passed existing counting behavior without new production code; no fabricated RED claimed.

Ruling: expand test-only files to repair physical fixtures exposed by stronger selected-payment validation — existing expected gameplay remains, canonical catalog and physical allocations become real. Cost if wrong: test fixture assumptions could mask a rule change; assert exact existing events/results and independent token movements, and run complete engine/server/browser suites. Own code delta remains only one import and selected paid-reroll branch in dirty index; reverse --check passed.

Final review: sole fresh-context /root/review_reroll_payment, read-only, no tests/builds/edits. No Critical/Important findings. Final: minor (deferred): parameterize no-catalog cases with each sole surviving empty Clue zone; current predicate handles them but individual predicates lack dedicated regression coverage. Final: minor (deferred): use identical physical content during every phase of repaired success fixtures (some start/decline with minimal content and pay with physicalContent). No known runtime defect; selected payments already exercise strict content.

Final: Ruling: historical dirty foundation excluded from reviewer scope — author preserves foreign hashes and reviews only own exact patch; cost if wrong is foreign change contamination. Final: Ruling: full Key admission/discount/consent and unsupported abilities remain outside this bounded fix — no support count promotion; cost if wrong is delayed full feature, not partial admission. Final: Ruling: initial-roll/decline validation and restore authentication remain unchanged — the claim is selected-payment consistency only; cost if wrong is overstating broader guarantees, avoided by explicit status scope. Final: Ruling: reviewer did not execute checks — author owns sequential actual command evidence; cost if wrong is an unverified success claim, prevented by recorded exit codes/results below.

Verification: lint5/5(3cached), typecheck5/5(3cached), sequential. Initial sandbox pnpm test failed server matchmaking:105pass/302fetch-failed; engine was interrupted by Turbo when server failed. Identical permitted-loopback retry follows; no product/config/RNG/timeout repair.

Permitted retry: engine122files/2834tests passed fresh, content175/protocol24 cached; server405pass/2fail. The actual Glass weighted reroll/reconnect cases rebuilt the full Clue reserve but retained setup board-clue zones, duplicating physical IDs. Fixed only that initially-clean test fixture: clear board markers and corresponding private zones when rebuilding supply, set colleague count0 matching empty holdings. Existing two real transport scenarios then GREEN2/2(253ms), preserving weighted success loss, owner rejection, reconnect and prevention accept/decline. This is the same fixture-conservation ruling above, not a new gameplay fix or reviewer finding; no second reviewer dispatched.

Final sequence after fixture correction: lint5/5(4cached), typecheck5/5(4cached), permitted-loopback test8/8(7cached; server407fresh19s; engine2834fresh in preceding retry), build5/5(4cached). Product unchanged after review; only server fixture repaired from observed failure. Serial fresh-server Playwright follows. Existing pnpm/Turbo warnings do not affect exit0; no package/config/timeout changes.

Task2 complete: serial permitted fresh-server Playwright default7/7(28.7s), Norman2/2(16.9s), Spell2/2(19.7s), all exit0. No overlapping Nuxt processes. Reviewed own code/test/docs diff and whitespace; exact patch reverse --check passes. Foreign GameRoomTest8BA6F24865586DEBBAFB7EA5FBD70F7CA674B21BF859CA752A15FEF3DC32B9C0 and lightning-doc5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged. Original index baseline26F025CA7ED6F541E12CD2BB952EC4AEF3A6D2C1CD865368F06C2F2B28B7B14C saved before edits; only exact own patch included, not historical source foundation. Full checks certify combined dirty workspace.

Finishing-a-development-branch uses standing authorization for current-branch scoped local commit, with11 own initially-clean/new files only. No PR/push/merge/publish/worktree/schedule changes. Final memory records actual Git commit and runtime after commit returns. Remaining minors are test-only coverage/fixture consistency suggestions above. Next: implement Silver Key's source/round usage and actual discounted callers from settled ed20007 contract; shared ordinary reroll conservation is now done and must not be repeated. All five payment lifecycles and separate Other World reroll/holder consent still required before admission; support counts unchanged.
