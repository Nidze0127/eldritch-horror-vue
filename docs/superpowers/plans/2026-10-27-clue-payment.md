# Conserved Clue payment implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current directory/branch. No worktree. User authorizes self-review and self-approval.

**Goal:** Deliver a live conserved payment quote/consume prerequisite serving Norman action and Nightmares.
**Architecture:** Internal pure helper reuses complete Clue inventory validation and existing Norman usage. Callers retain lifecycle guards, events and transaction boundaries. No Silver Key admission.
**Tech Stack:** pnpm10.28.0, TypeScript, Vitest3.2.7, Colyseus0.18.5/schema5.0.32, Nuxt4.5.2, Playwright1.63.0.
**Spec:** docs/superpowers/specs/2026-10-27-clue-payment-design.md

## Global constraints

No packages, framework changes, worktree, push, merge, publish or schedule changes. Historical dirty index.ts/GameRoom.test.ts/lightning docs and foreign scratch excluded. All runtime assertions concern combined dirty workspace. Private quote never serialized publicly. Existing contract's full Key behavior remains future work.

## Review focus

- Zero actual Clues under Norman must still validate physical conservation.
- Failed quote consumption must not consume Norman usage or mutate holdings.
- Changed held identity, count, round/version and actual cost must reject stale quotes.
- Nightmares decline and restoration retain complete validation and exactly-once seat progress.
- Norman action RNG failure retains input/resources and existing event counts.

## Task 1: Reproduce conservation gap and implement live payment

**Files:** Create packages/engine/src/clue-payment.ts and test/clue-payment.test.ts. Modify src/norman-action.ts, src/haunting-nightmares.ts and test/norman-action.test.ts (all initially clean).
**Interfaces:** `CluePaymentMode = "clues" | "norman"`; `quoteCluePayment(state,playerId,nominalClues,mode,content): CluePaymentQuote | undefined`; `consumeCluePayment(state,quote,content): boolean`. Quote owns actual cost/held identity/round/version. No events. Caller supplies atomic clone.

- [x] Confirm predecessor idle/completed ed20007, finalized memory23:17:12Z; inspect instructions/docs/status/diff/history/versions and unfinished ledger.
- [x] Brainstorm smallest immediately used prerequisite, write spec/plan, self-check and self-approve. Ruling: extract live ordinary/Norman payment first because current Norman validation omits complete conservation; full Key runtime remains pending, not partially admitted. Cost if wrong: extra migration work later, not unsupported gameplay.
- [x] Add Norman regression for missing unheld canonical token and duplicate canonical definitions; run focused test and observe behavioral RED before production edits.
- [x] Implement quote/consume and connect Norman and Nightmares; direct tests cover successful/invalid/stale/JSON/zero-token/once-only cases; run focused suite GREEN.

## Task 2: Independent review and final checks

**Files:** Same sources/tests plus this ledger and status doc. Reviewer read-only, fresh context; no parallel builds.
**Interfaces:** Consumes Task1 runtime, produces findings and verified scoped commit.

- [x] Dispatch exactly one clean-context reviewer. Reproduce substantive findings RED, fix GREEN, record rulings.
- [x] Sequential pnpm lint, typecheck, test, build; actual room suite; sequential default/Norman/Spell Playwright. No root Vitest, no shared Nuxt overlap.
- [x] Review diff/whitespace/foreign hashes, stage only own initially clean/new files, local scoped commit, memory and next-step orientation.

## Execution ledger

Baseline ed20007 on current branch. Three historical dirty files match prior memory. New .superpowers/clue-payment logs kept outside commits. User authorization supersedes skill approval questions/worktree/menu requirements. No extra reviewer for design: author self-review as requested, sole independent reviewer at completion.

Task1 complete: initial behavioral RED3/39 (missing unheld canonical Clue with/without Sanity reached shuffle instead of rejecting; duplicate canonical definition accepted). Root cause was Norman's local validator omitted total count and canonical-definition uniqueness, already enforced by Statue/Nightmares. Reused that validator in immediately consumed quote/commit; callers GREEN57/57. Added22 direct behavioral cases; focused5files122/122. No new RNG behavior. Native PowerShell commands/logs substitute for shell-specific skill scripts; tracked ledger is authoritative.

Task2 review: sole fresh-context /root/review_clue_payment read spec/plan/source/tests, no material findings, no edits/tests/builds. Final minor (deferred): test a valid conserved holdings-count change between quote and consume; existing test changes count inconsistently, while identity comparison already rejects legitimate changed holdings. Deferred as coverage-only; no known runtime defect. Final Ruling: reviewer declined unrelated dirty files, full Key admission and verification — author checks unchanged hashes and actual command results; Key remains unsupported by explicit scope. Cost if wrong: foreign work contamination or overstated support; prevent with scope/hash checks and explicit status.

Verification so far: sequential lint5/5(3cached),typecheck5/5(3cached). Initial sandbox test failed real-room connections with MatchMakeError fetch failed. Identical permitted-loopback test passed8/8(6cached),engine2819fresh,server407fresh22s,content175/protocol24 cached. Real server suite includes existing Norman action/Spell and Nightmares owner/reconnect flows. Then build5/5(4cached). No product/config/timeout repair. Serial browser configs follow; logs .superpowers/clue-payment.

Task2 completed: serial fresh-server permitted Playwright default7/7(26.9s),Norman2/2(16.9s),Spell2/2(20.0s),all exit0. Full real-room suite contains Norman atomic remote discard both payment modes, wrong-player/malformed payment/closed-Gate rejection and Nightmares restored colleague prevention accept/decline. No new network semantics introduced. Foreign dirty hashes unchanged byte-for-byte: index26F025CA7ED6F541E12CD2BB952EC4AEF3A6D2C1CD865368F06C2F2B28B7B14C;GameRoomTest8BA6F24865586DEBBAFB7EA5FBD70F7CA674B21BF859CA752A15FEF3DC32B9C0;lightning-doc5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57.

Final diff/whitespace and scope inspected; only8 own clean/new source/test/docs files staged. No own edits to historical dirty files and no patch needed; never reapply their existing patches. Finishing-a-development-branch uses the user's standing current-branch scoped-local-commit authorization; no integration menu, PR/push/merge/publication/worktree/schedule change. Memory records actual commit and time after Git returns. Next: extend this used foundation with the full Silver Key source/usage capability and all remaining payment/reroll callers from ed20007 before admission; do not repeat audit/contract or this ordinary-payment extraction. The direct quote is private transient consistency data, not a production save migration or authenticated client token.
