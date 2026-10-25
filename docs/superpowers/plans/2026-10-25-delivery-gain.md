# Delivery Service acquisition implementation plan

> Use superpowers:executing-plans inline in current branch/directory, no worktree.

**Goal:** Complete live Delivery Service purchases.
**Architecture:** Extend private paid purchase queue; focused delivery module validates source, recipient and physical Item transfers. Existing RESOLVE_DECISION, public owner decisions and generic choice panel.
**Tech Stack:** Colyseus0.18.5, Vitest3.2.7, Playwright1.63.0, cached pnpm10.28.0.
**Spec:** ../specs/2026-10-25-delivery-gain-design.md

## Global constraints
No packages/new commands/General12 admission. Preserve dirty foundations as exact own applied patches only.

## Review focus
Recipient changes during pause; pending paid physical sources during recycling; Artifact transfer does not grant five Clues/reset round use; Item selection is multi-select in UI; zero delivery still validates source and discards.

### Task 1: Complete acquisition
Files: new engine delivery-gain.ts and test; sanctuary-gain.ts queue, index.ts dispatch; content typed descriptor/schema; protocol continuations; encounter-item-rewards immediate guard; EncounterChoicePanel multi-select; new room/browser tests and fixture.
Interfaces: deliveryOptions(state,content,playerId), deliveryResumeValid(state,content), advanceDelivery(state,content,context) and finishDelivery(state,selected,events) integrate with PurchaseGainCheckpoint. Private checkpoint retains recipient and original Item IDs. Transfer uses canonical holding category.
- [x] Write engine contract tests; run package-local Vitest and observe missing-effect/decision RED.
- [x] Implement descriptor, queue and resume validation/transfer; focused GREEN with Sanctuary/Ritual/Item regressions.
- [x] Real two-peer room reconnect/owner/privacy and browser multi-select/zero/reload tests.
- [x] One independent clean-context final review; important findings RED/GREEN.
- [x] Sequential cached-pnpm lint/typecheck/test/build and default/Norman/Spell/focused browser configs.
- [x] Update docs, inspect diff, save exact already-applied patches/reverse check, scoped local commit.

## Ledger
Self-review covers every spec contract with named test matrix above; self-approved. Baseline586c1f9. Only dirty originals index.ts/GameRoom.test.ts and untracked .superpowers present. Backups .superpowers/delivery-gain. Prior patches already applied; never reapply. Full checks validate combined workspace. All work inline; one reviewer at end.

### Recovery and review (2026-10-25)
Recovered this same unfinished iteration after interrupted runs, rather than starting another feature. Existing spec/plan remain self-approved. The original baseline ledger and backups show only index.ts/GameRoom.test.ts were dirty before Delivery work; all other Delivery files belong to this resumed iteration. Historical foundations in the two originals stay outside the commit, with the exact already-applied Delivery patches; reverse --check --unidiff-zero passed.

Systematic debugging: both recorded review regressions have one root cause, the network selectedOptionIds max20 bound, not the multi-select UI. Reproduced protocol RED1/1 again, raised bounded input to54 (a bounded capacity above the complete base-game Item set), GREEN1/1 plus focused engine44/44. The real room regression sends all33 base Item Assets/Artifacts. Existing per-decision legality/uniqueness checks still govern every selection. No framework APIs or packages added. Installed Colyseus0.18.5, Nuxt4.5.2, Vue3.5.42, Playwright1.63.0 verified. Actual Delivery scan viewed again and matches any-number Items to one other investigator on any space, then discard.

One independent fresh-context final reviewer inspected the entire unfinished change and ran engine16/16; no additional actionable findings beyond the already-reproduced selection bound. Initial full sandbox server suite failed loopback MatchMakeError fetch failed; identical permitted retry passed350, including mixed/all-Item Delivery reconnect scenarios. Final engine2115/content166/protocol23; root test8/8 (seven caches on permitted retry). Lint5/5 and typecheck5/5 fresh passed. Logs for recovery: .superpowers/delivery-resume; original RED16/16 and browser logs: .superpowers/delivery-gain.

Ruling: continue the interrupted Delivery iteration and commit its own previously-created files, not historical dirty foundations. The recovery is part of the same authorized task; no unrelated files or secrets are staged. Source patches are ALREADY APPLIED; never apply twice. Verification covers the combined workspace, not a clean checkout missing historical patches.

Next iteration: inspect actual General12 City scan and Service reward callers. All printed Service abilities now have live purchase implementations, but encounter reward selection, immediate continuation, physical Reserve/deck provenance and restoration still need a complete contract before admitting General12. Do not simply whitelist Services or repeat completed acquisition work.

Final verification: build5/5 (three caches), sequential Playwright default7/7, Norman2/2, Spell2/2, Delivery2/2, all exit0. Staged diff --check clean; both already-applied source patches reverse --check --unidiff-zero pass. No push/merge/publish/worktree/schedule changes.
