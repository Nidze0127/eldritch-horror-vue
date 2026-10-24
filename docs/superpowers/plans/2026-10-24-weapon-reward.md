# Terminal Weapon Asset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** resolve terminal random Weapon rewards through existing physical Asset search.
**Architecture:** pure helper trait parameter, narrow parser, server reuse.
**Tech Stack:** TypeScript, Vitest3.2.7, Colyseus0.18.5, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-weapon-reward-design.md

## Global Constraints
No packages, new commands, Other World, nonterminal rewards, readiness changes or acquired ability activation. Preserve dirty foundations.

## Review Focus
Weapon vs Item matching; empty deck recycle; no eligible supply; restored nonterminal queues; unsupported immediate on-gain Weapon. Tests pin these cases.

## Task1: complete Weapon domain
- [x] Add weapon-reward.test.ts using existing fixtures: General05 parser/success/failure; exact physical search/supply boundaries and restored guard. Run focused test RED.
- [x] Modify encounter-instructions.ts asset union/parser/labels; encounter-item-rewards.ts validate weapon/deck and add optional trait argument to gainEncounterItem; index.ts pass firstEffect.trait for deck gain. Run focused GREEN plus Item regressions.
- [x] Extend existing clean ItemReward.test.ts real-room helper with a Weapon General05 case reusing room setup, private checks/reconnect. Run real room.
- [x] Fresh independent reviewer, fix important findings RED->GREEN; sequential lint/typecheck/test/build and default/Norman/Spell Playwright.
- [x] Update architecture/ledger, save exact own index patch and reverse-check, scoped local commit.

Self-review: interfaces and acceptance mapped; self-approved. Baseline5c1fc04; no unfinished iteration or concurrent active repository chat. Original index/GameRoomTest saved under .superpowers/weapon-reward. No inherited patch reapplied.

## Execution ledger
Initial RED6/11 expected parser/unsupported encounter -> GREEN32 Item+Weapon. New fixture lacked Condition physical pool, diagnosed via gainCondition; initialized existing pool and asserted physical Detained ID. No production condition change. Added genuine JSON owner/reroll/nonterminal regression: GREEN33/33. Real two-peer room1/1 passed permitted loopback after sandbox fetch-failed; JSON/actual reconnect, foreign owner, injected option, replay, public gain/private deck verified.

Independent clean-context reviewer review_weapon: no actionable findings, actual General05 scan viewed,33/33 focused tests and both reverse checks independently pass. No production edits after review. Using verification-before-completion and finishing-a-development-branch; preauthorized scoped local commit, no integration/push/publish/schedule change.
Final sequential lint5/5,typecheck5/5,test8/8 all fresh(engine2056/content166/protocol22/server346). Initial build sandbox EPERM creating Nuxt generated node_modules/nostics; identical permitted retry5/5(4matching caches), no code workaround. Default Playwright7/7. Remaining configurations recorded below when complete.

Sequential Norman2/2 and Spell2/2 passed exit0 after default7/7; all configurations separate. Logs .superpowers/weapon-reward/final-*. No important/minor review findings or unresolved rules. Only documentation changed after final source review.

Final diff reviewed, both exact already-applied zero-context patches reverse-check clean. Dirty source foundations preserved outside commit; baseline SHA256 index287F53309F96837CD99E347DAE856533D843AD7EC7FDF90C0113F5B761EBB223 / GameRoomTest381319E776D28F43592228D1919D8943E53A54D60047E0266EB23F4BE0C3E702. Full gates validate combined workspace, not clean checkout missing prerequisites. No packages/worktree/push/merge/publish/schedule changes.

Next candidate: actual General12 City Service reserve/deck rewards and printed Service on-gain effects. Inspect actual encounter/Service scans and existing recovery/discard handling first; granting an inert Service or whitelisting IDs is insufficient. Choose a complete necessary slice after fresh self-approved spec/plan. Do not repeat Weapon/Item acquisition, Artifact lifecycle or Cthulhu24/24. Nonterminal acquisitions, Other World, broader possessions/devouring/awakening remain closed.
