# Terminal Item Asset rewards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current checkout, explicitly authorized.

**Goal:** Complete scan-backed General03 City via terminal Item Asset rewards.
**Architecture:** Pure encounter-item-rewards helper owns supply validation, terminal placement and atomic physical gain. Existing queue/owner decision orchestration dispatches it. No acquired ability activation.
**Tech Stack:** TypeScript, installed Colyseus0.18.5, Vitest3.2.7, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-24-item-reward-design.md

## Global Constraints
No packages/worktree/push/merge/publish/schedule changes. Preserve initial dirty foundations; only own exact already-applied patches committed for index.ts/GameRoom.test.ts. Engine pure, server authoritative, deck private.

## Review Focus
Post-gain effects must remain closed; restored reserve source changes rejected; random search must not skip unsupported future abilities; empty-deck recycle/refill must conserve cards; lethal failed encounter must stop before Item selection. Task1 tests each; task2 tests owner/privacy/restoration.

### Task1: pure engine integration
Files: new encounter-item-rewards.ts, test/item-reward.test.ts; encounter-instructions.ts, index.ts, protocol ASSET_GAINED union.
- [x] Write failing full General03 tests: reserve and deck successes; fail Health+Item; terminal rejection; corrupt supply before RNG; JSON/owner/stale/injected choices; empty supply/recycle/refill/discard search/shuffle rollback/defeated holdings.
- [x] Run engine package-cwd cached pnpm exec vitest run test/item-reward.test.ts; require intended unsupported RED.
- [x] Implement `validateItemRewards(state,nodes,content): string|undefined`, `reserveItemRewardIds(state,content): string[]`, `gainEncounterItem(state,playerId,source,content,context,selectedId?): CommandResult`; parse/label Item rewards, recursive terminal validation and queue/decision dispatch. Add encounter event source.
- [x] Run focused tests GREEN and relevant encounter/lifecycle regressions.

### Task2: real multiplayer and completion
Files: new server test/ItemReward.test.ts, exact GameRoom.test registration patch; architecture/item-reward.md.
- [x] Write/run live two-peer General03 success test (shared engine RED/GREEN already covers gameplay; no additional server implementation); verify owner-only choice and source restoration/reconnect, invalid selection rejection, physical gain/refill/public synchronization and hidden deck.
- [x] Run live GREEN after task1. No new network command or schema needed.
- [x] One independent fresh-context reviewer; reproduce important findings RED and repair GREEN.
- [x] Sequential cached pnpm lint/typecheck/test/build, separate real multiplayer and default/Norman/Spell Playwright configurations.
- [x] Update docs/ledger, inspect diff, save exact own dirty-file patches, reverse --check, scoped local commit; update automation memory and next candidate.

Self-review: spec requirements mapped to tests/tasks; no missing interfaces. Self-approved under explicit automation authorization.

## Execution ledger
Baseline c587fb0. Read memory/AGENTS/CODEX/current lifecycle ledger and Git diff/log. No unfinished iteration or other active repository chat. Saved dirty originals in .superpowers/item-reward. Actual General03 front read. Using brainstorming, writing-plans, executing-plans and TDD; systematic debugging for unexpected failures. No inherited patch applied again.

### Implementation evidence
Initial RED10failed/7passed, expected unsupported parser/encounter. GREEN17/17, then two genuine recycling failures added RED2/19 and repaired by recycling initialized empty Asset decks after ordinary encounter discard/prevention. Final own21 tests; full engine90files/2044tests pass. Recursive dynamic validation originally treated alternative test branches as sequential at nested calls: terminal checks now run once over the root queue, nested ordinary validators remain unchanged. ES2022 target uses a reverse index loop rather than findLastIndex. Two new-test assertions corrected: pendingDecision uses optionLabels; encounter-card recycle adds an unrelated shuffle. No product workaround.

Direct official Reference Guide successfully read from images-cdn old path; Searchp10 explicitly says bottom-to-top, used for new trait search rather than copying existing Ally findIndex behavior. Terminal restriction deliberately keeps General01 Wilderness closed. No acquired ability activation claimed.

Real two-peer room passed1/1 after sandbox fetch-failed and identical permitted loopback. New test initially treated Schema comma-delimited fields as arrays; fixed test to decode existing fields, no Schema/product changes. JSON/actual reconnect, foreign owner, injected Ally, replay rejection, public holdings/reserve and private-deck filtering verified. No separate gameplay room RED after shared engine GREEN (no server implementation change was needed).

### Final review and gates
Independent clean-context reviewer review_item_reward: no actionable findings; independently viewed General03 scan and official rules,21/21 new focused tests, both reverse --check --unidiff-zero pass. No source changes after review.
Sequential cached pnpm lint5/5,typecheck5/5,test8/8 all fresh (engine2044/content166/protocol22/server345), build5/5(3matching caches). Separate actual two-peer room1/1 passed. Default Playwright7/7, Norman2/2 and Spell2/2 passed sequentially; all processes exited0. Logs .superpowers/item-reward/final-*.

Final diff and both exact own zero-context patches reviewed and reverse-checked. Only11 scoped files staged; index.ts/GameRoom.test.ts originals and .superpowers remain outside commit. These ALREADY-APPLIED patches depend on prior dirty foundations; NEVER apply twice. Baseline SHA256 index DDB67FE748AE3B39820670E8F969035130ACA899281C399784C0F994C0C18837 / GameRoomTest064C3BB2E9EF50CCB340A05FE734FC680107245321323AFEB55015D044DDAD46. Checks cover combined workspace, not clean checkout missing prior patches. Finishing-a-development-branch follows the user's preauthorized scoped local commit. No deferred findings or unresolved rules. No push/merge/publish/worktree/packages/schedule changes.

Next candidate: inspect actual General05City and regional terminal Weapon Asset reward scans/canonical instructions, then self-approved design/plan for a complete supported terminal Weapon slice if confirmed. Do not repeat General03, Item reward supply/recycling or completed Artifact lifecycle. Nonterminal General01Wilderness needs separate acquired-card applicability/prevention and remains closed.
