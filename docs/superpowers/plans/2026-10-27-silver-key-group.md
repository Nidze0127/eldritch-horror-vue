# Silver Key group payment implementation plan

> Required execution: superpowers:executing-plans inline in current branch, one final fresh-context reviewer.

**Goal:** owner consent for an atomic discounted All For Nothing allocation.
**Architecture:** extend existing all-for-nothing state machine and source binding; reuse quoteCluePayment/consumeCluePayment, authoritative dispatcher and private snapshots.
**Stack:** installed TypeScript, Vitest3.2.7, Colyseus0.18, Nuxt4.5.2, Playwright1.63.0; no dependency changes.
**Spec:** docs/superpowers/specs/2026-10-27-silver-key-group-design.md (self-reviewed/self-approved).

## Constraints and review focus
Preserve foreign dirty sources; only exact own applied patches. Never admit Key acquisition. Check zero-token recycle, colon IDs, stale bindings including declines, combined Norman units, full atomic rollback after consent.

## Task 1: group runtime RED to GREEN
- [x] New engine test silver-key-group.test.ts exercises actual executeCommand lifecycle for cost1/2, Lead/colleague, decline, JSON tamper, mixed/Norman/colon IDs and rollback. Run in package cwd; record behavioral RED.
- [x] Extend all-for-nothing.ts checkpoint with stage/proposal/declined marker and exact Key binding. Add one runtime schema continuation in protocol/src/index.ts and authoritative dispatch in dirty engine index.ts. Aggregate per-payer nominal units into payment quotes; consume on clone only after consent.
- [x] Focused new/existing All For Nothing, payment and Nightmares tests GREEN; diagnose failures before changing code.

## Task 2: transport and finalization
- [x] Real room test against existing server registration: wrong owner, reconnect, snapshot, isolation/replay. Add focused consent browser path if existing harness allows it.
- [x] Update architecture status; sole fresh-context reviewer static scope; reproduce substantive findings RED and fix.
- [x] Strict sequential pnpm lint, typecheck, test, build; serial default/Norman/Spell browser configs plus group path. Record outcomes and limits.
- [x] Review diff, save own applied index/GameRoom test patches, reverse --check; scoped commit; finalized memory and next runtime dependency.

## Execution journal
Plan self-reviewed and self-approved: requirements map to the two tasks; current branch inline per user. Prior 88cda1a complete and idle; no parallel iteration. Chosen independent group consumer before shared rerolls; no partial card admission.


Task1: actual Key scan visually checked by author. Initial new18 RED14failed/4pass: source option absent; dependent consent/restoration cases could not reach checkpoint before feature. GREEN18/18; supplementary five source/recycling cases added after GREEN, not claimed RED; final23new +38existing +22Nightmares +24payment =107focused pass. Existing synthetic full-catalog room fixtures initialize round1, Key ledger and conserved Artifact deck explicitly; production START_GAME already does so. No packages/configuration workarounds.

Task2: sandbox four rooms fetch-failed; permitted loopback4/4 passed. New focused browser with three seats1/1 passed. Sole fresh-context static reviewer /root/review_silver_key_group found P1 missing production shuffle context for new consent and P2 private allocation in publicly copied prompt. Verified both code paths; added real room regressions, RED2/2 with exact stuck-consent and public-summary failures. Fixed by including consent in serverMythosContext routing and moving allocation into owner-only accept option label with generic prompt. Server GameRoom.ts was initially clean and is own scoped change. Permitted room GREEN4/4 including empty pool/multiple discards recycling, both decisions, JSON forgery, reconnect/replay, isolation. No second reviewer. Final full sequence restarted after these fixes.

Ruling: source-aware group caller is independently complete before shared test work, preserving original no-solved branch and ordinary Clue/Norman payment. Cost: global admission remains closed; do not mistake this for implementing shared-test or Other World capabilities. The full decision is bound, including private labels; no public field contains proposal details. Initial lint5/5/typecheck5/5 passed before reviewer fixes; only the restarted final sequence below certifies final runtime.


Final verification after reviewer fixes, strictly sequential: lint5/5(3cached), typecheck5/5(3cached), permitted-loopback test8/8(0cached): engine2931/content176/protocol25/server415(22s), all exit0. Sandbox build4/5 failed EPERM mkdir .output/server/node_modules/nostics; permitted unchanged build5/5(0cached,16.7s) passed. No source workaround or dependency change. Serial fresh-server CI=1 Playwright: default initially7pass+1fail because newly added fixture-only spec was collected against normal server. Added its filename to existing default testIgnore, matching other fixture configs; corrected default7/7(34.4s), Norman4/4(23.8s), Spell2/2(20s), group1/1(15.9s), all exit0. No parallel Nuxt processes or timeout changes. Logs .superpowers/silver-key-group/.

Final staged diff and whitespace reviewed; both exact own patches pass standard git apply --reverse --check. n1 context avoids whitespace-only hunk-edge markers. index/GameRoom originals and foreign lightning doc/exec docs/.superpowers remain outside commit. Baselines: index AAF39B1C574F07BD4D1A84F30BC87DC62BE39A1025930FC9303492FE377D868A; GameRoomTest45F8AA40CD6928B4CD12A5C0AAD02B20522825B0AB5AE823CFC817909367CF79. Combined after own changes: index F79C9284CC4EEB0A2B4AB903E13276DC1082F164B9FCC86B96193E0FEE0FD4A9; GameRoomTest3FA8AE8D9B231C1AC05E177ED7B3240EE27638582BB41577A0181CADE609844D. Foreign lightning doc5172A96B17704E9E0710C2C8D5CB2D292DE9D74D1FE3E7A5017200A6C4811C57 unchanged. Own initially-clean GameRoom.ts production delta is one continuation routing term, committed normally. Dirty originals only represented by already-applied docs/superpowers/patches/2026-10-27-silver-key-group-{index,GameRoomTest}.patch; NEVER reapply.

All approved tasks completed. Checks certify combined dirty workspace, not clean checkout without applied prerequisites. Scoped local commit only; no PR/push/merge/publish/worktree/schedule changes. Next: IMPLEMENT shared paid rerolls + initial zero-Clue checkpoints with source/test/continuation/restoration/Trish bindings; retain consumed round discount across state extensions. Independent Other World per-test reroll and relevant co-possession/transport remain before acquisition. Do not repeat audits/contracts, Norman/Nightmares/Statue/group payments or ordinary payment extraction.
