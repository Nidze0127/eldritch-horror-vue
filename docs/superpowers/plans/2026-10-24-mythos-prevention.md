# From Bad to Worse prevention implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline in this directory/branch.

**Goal:** Apply existing printed prevention Items to a live Mythos ordinary loss with exact resume.
**Architecture:** Private checkpoint in engine; source/decision helpers in focused mythos-prevention.ts; existing RESOLVE_DECISION and generic UI. Server supplies context for the new continuation and existing lifecycle restoration.
**Tech Stack:** pnpm10.28.0, TS5.9.3, Vitest3.2.7, Colyseus0.18.5/schema5.0.32/SDK0.18.2, Nuxt4.5.2/Vue3.5.42, Playwright1.63.0 (installed).
**Spec:** docs/superpowers/specs/2026-10-24-mythos-prevention-design.md

## Global constraints
No Statue/awakening/possession expansion, package addition, worktree or schedule changes. Preserve dirty index.ts and GameRoom.test.ts; exact own patches only. Checks cover combined workspace.

## Review focus
Original card binding; physical source substitution after JSON; simultaneous lethal losses; Clue discard after prevention exactly once; private colleague decision and reconnect.

## Task 1: Engine checkpoint and network continuation
Files: create packages/engine/src/mythos-prevention.ts and packages/engine/test/mythos-prevention.test.ts; modify index.ts, protocol index.ts, GameRoom.ts.
Interfaces: privateState.fromBadToWorseLoss stores cardId/playerId/healthLoss/sanityLoss/clueLoss/declinedAssetIds/offered; continueFromBadToWorse(state,content,context?) returns CommandResult; source helpers consume existing encounterDamagePreventions and physicalAssetIsUnique. Protocol adds mythos_damage_prevention continuation; no new client command.
- [x] Write failing acceptance/decline/partial/lethal/private/restore/order/invalid-source/card tests. Run package-cwd Vitest, expect new prevention assertions to fail.
- [x] Implement checkpoint before damage, bound owner choices and exact-once loss/Clue completion. Keep checkpoint private. Add context dispatch.
- [x] Run focused Vitest including mythos-reckoning and encounter-prevention; expect pass.

## Task 2: Real room, review and verification
Files: own patch to apps/server/test/GameRoom.test.ts; architecture status doc and exact patches.
Interface: Task1 continuation passes existing owner-only decision delivery and JSON private state.
- [x] Real two-peer test: guest Item prevents host loss; reject host resolution, preserve private options through reconnect, finish physical discard once. Run focused Mocha.
- [x] One independent clean-context final reviewer; reproduce material findings RED then fix GREEN.
- [x] Sequential pnpm lint/typecheck/test/build, real multiplayer and default/Norman/Spell Playwright. Review diff, reverse-check own patches and scoped commit.

## Self-review, approval and ledger
Self-approved under delegated user authority; task interfaces agree on private checkpoint and new continuation. Initial HEAD c08fd96; dirty shared originals saved byte-for-byte in .superpowers/mythos-prevention. No unfinished prior iteration found. Actual three scans read before design. Tests validate combined workspace, not clean checkout lacking prior patches.

- Task1 RED:11/15 failing, new prompts/source validation absent. First GREEN exposed manual privateState clone dropping checkpoint; added explicit deep clone. Fixture Condition IDs corrected to canonical physical format (projection validates them). Focused GREEN132/132 across new15, Mythos61 and existing prevention56; engine typecheck passed.
- Task2 room: sandbox matchmaking fetch failure reproduced, permitted loopback retry isolated missing Spell fixture setup, corrected with actual initialized inventory (no product workaround). Real two-peer acceptance and decline with private delivery, JSON restore, actual socket reconnect and stale decision rejection:2/2 pass.
- Ruling: use existing ASSET_DISCARDED reason mythos rather than encounter for the new caller; protocol already supports it. No new event shape.

- Independent clean-context reviewer /root/review_mythos_prevention visually verified all three scans, reviewed own deltas against saved dirty baselines, private projection, timing, conservation, restored source binding and defeat/room integration. No actionable findings; independently reran132/132 focused tests. No reviewer fixes required.
- Final sequential verification: pnpm lint5/5, typecheck5/5, test8/8 (all fresh: engine1751/content166/protocol22/server318), build5/5 (3 current cached tasks). Real two-peer new tests2/2 included in server318. Root test delegates to package cwd through Turbo; no root Vitest archive scan. Default7/7, Norman2/2, Spell2/2 Playwright completed sequentially, without Nuxt overlap. Logs .superpowers/mythos-prevention.
- Both exact own already-applied patches pass git apply --reverse --check; staged diff --check passes. One-line patch context trims only boundary blank context with adjusted valid hunk coordinates to avoid whitespace warnings; patches were not applied. Dirty source foundations and untracked local logs stay outside commit. Full checks validate combined workspace, not clean checkout without prerequisites.
- Integration: use finishing-a-development-branch with user-authorized scoped local commit; no worktree, push, merge, publish or schedule changes. All approved tasks complete. Next: design Tide of Despair ordinary-loss branch using its own caller-safe continuation; do not activate Statue or claim complete global prevention.
