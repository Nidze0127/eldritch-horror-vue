# Wireless Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline in current checkout.

**Goal:** Complete live Wireless Report purchase and private resumable Clue transfer.
**Architecture:** Extend private paid gain queue; extract used Trade physical transfer helper without behavioral change. Server remains authoritative.
**Tech Stack:** TypeScript, installed Vitest3.2.7, Nuxt4.5.2, Colyseus0.18.5; cached pnpm10.28.0. No packages.
**Spec:** docs/superpowers/specs/2026-10-25-wireless-gain-design.md

## Global Constraints

Preserve dirty index.ts/GameRoom.test.ts foundations; capture exact already-applied own zero-context patches only. No push, merge, publish, worktree or schedule change. Never apply historical patches twice. Explicit UTF-8. General12 stays closed.

## Review Focus

- Changed physical token order with unchanged count must reject even decline.
- Remote recipient defeats or stale public counts reject without partial transfer.
- Earlier/later paid Service choices execute once in selection order.
- Empty deck recycling/refill failures roll back transfer and source discard.
- Owner-only reconnect options never contain Clue face IDs.

### Task 1: complete engine/content/protocol slice

Files: new wireless-gain.ts, held-clues.ts, wireless-gain.test.ts; modify sanctuary-gain.ts, index.ts (own patch), assets.ts/test, protocol/index.ts, encounter-item-rewards.ts.
Interfaces: WirelessCheckpoint holds recipient bindings and heldClueIds; wirelessResumeValid(state,content):boolean, advanceWireless(state,content,context):string|undefined, finishWireless(state,selections,context,events):boolean; shared transferHeldClues(state,from,to,amount):boolean.
- [x] Write engine tests listed in spec through public executeCommand, watch failures from inert source.
- [x] Run package-cwd pnpm exec vitest run test/wireless-gain.test.ts; expected RED.
- [x] Implement descriptor, private queue and validated choices; actual transfer uses shared helper. Add immediate descriptor to encounter reward guard.
- [x] Focused Wireless/Delivery/Sanctuary/content tests expected all pass.

### Task 2: multiplayer and browser

Files: new WirelessGain.test.ts, browser fixture/config/spec; GameRoom.test.ts own registration patch; EncounterChoicePanel.vue skip transfer button.
Consumes Task1 continuations and existing RESOLVE_DECISION command. Produces real reconnect/privacy proof.
- [x] Add real-room acceptance/skip, restoration both stages, ownership/privacy/conservation assertions.
- [x] Add browser reload/accept/skip journey through two actual clients.
- [x] Run focused room/browser tests; expected pass; if defect appears reproduce RED then repair.

### Task 3: review, checks and scoped commit

- [x] One clean-context independent reviewer reads spec/plan/source/tests/scan, report actionable findings. Material findings get failing tests then one fix pass.
- [x] Run sequential cached pnpm lint, typecheck, test, build; real room included. Then sequential default/Norman/Spell/Wireless browser configs. Expected exit0 each.
- [x] Update architecture/status/ledger, inspect diff, save own applied patches and reverse --check --unidiff-zero.
- [x] Commit new/clean own files and patches only; next candidate Charter Flight.

Self-review: contracts align, five Review Focus cases mapped to tests, no missing requirements. Self-approved per automation instruction.

## Execution ledger

Pre-flight: Task2 consumes Task1 continuations, matches; no interface conflicts. BASE7dd4e8b. Baselines saved .superpowers/wireless-gain. No unfinished previous iteration. Single final scoped commit chosen to keep complete slice reviewable.

Task1: complete, initial RED16/16 after correcting fixture to decline the successful Influence reroll offer through RESOLVE_DECISION (no product defect). GREEN60/60 Wireless/Delivery/Sanctuary; four additional boundary tests → Wireless20/20. Content8/8 and engine typecheck pass. Exact new descriptor mirrored in engine's independent type union.
Task2: complete, real room2/2 including both-stage JSON restore, owner reconnect, guest denial, counts/private tokens, stale replay; sandbox fetch failed, identical permitted loopback run passed. Browser2/2 accept/skip after owner reload passed with loopback. Initial sandbox browser run produced only startup warnings and was interrupted; permitted retry passed. Browser fixture server TypeScript has non-strict discriminant narrowing: !reroll.ok failed lint, corrected to existing ===false idiom; production unchanged.
Final independent fresh-context review: no actionable correctness/privacy findings, actual scan viewed, independently64/64. Coverage note: later Delivery after Wireless traced correct but no dedicated regression; documented exact coverage, no behavior defect. Declined historical foundation/encounter expansion: excluded by user's preservation and scope instructions; risk remains that checks validate combined workspace rather than clean checkout.

Final: minor (deferred): dedicated regression for later Delivery after Wireless; reviewer traced shared continuation correct. Earlier Delivery and both Sanctuary orders are tested; no product defect found.
Final: Ruling: historical dirty foundations and encounter-origin Service expansion remain excluded per explicit user scope; full checks cover combined workspace, not clean checkout lacking prerequisite patches. Cost if that assumption fails: pristine-checkout reproducibility is not established.
Verification so far: sequential lint5/5 (3 caches after fixture narrowing correction), typecheck5/5 (0 caches), test8/8 (0 caches; engine2135/content166/protocol23/server352). Build first sandbox mkdir EPERM at generated .output/server/node_modules/nostics; identical permitted retry5/5 (4 caches). Default Playwright7/7 passed; remaining configs running sequentially. Logs .superpowers/wireless-gain.

Post-review final browser run: default7/7, Norman2/2, Spell2/2 passed; Wireless accept passed but skip failed because randomized setup put a Monster in Arkham, so the fixture's real ACQUIRE_ASSETS was correctly rejected. Systematic debugging traced the server exception to fixture relocation of owner, not product behavior. Existing browser test RED1/2 reproduced. Fixture now relocates any Arkham Monsters to Rome while preserving physical instances; unchanged browser cases GREEN2/2. No production changes. Entire required sequential checks/configs are being rerun after this test-fixture correction.

Fixture follow-up: repeated final Wireless run reproduced RED1/2 again. First fixture correction moved physical Monsters but left the engine's derived monsterLocationIds stale. Read ACQUIRE_ASSETS guard and GameRoom derivation; corrected fixture to recompute monsterLocationIds from the preserved relocated instances. Unchanged browser journeys with --repeat-each2 now GREEN4/4. This supersedes the earlier incomplete fixture-fix claim. No product defect or runtime behavior change. Final required checks rerun; unaffected default/Norman/Spell final passes7/2/2 remain valid, Wireless rerun follows final checks.

Task3 complete: final sequential lint5/5 (4cached), typecheck5/5 (4cached), test8/8 (7cached, server352 fresh; engine2135/content166/protocol23 established fresh in earlier full pass), build5/5 (4cached). Default/Norman/Spell7/2/2 passed sequentially; after final fixture mirror correction Wireless repeat4/4 and final2/2 passed. Only fixture changed after independent review. Staged diff check and both reverse --check --unidiff-zero pass. All approved gameplay tasks complete; no substantive unresolved findings.

Integration: finishing-a-development-branch applied with existing explicit authorization for scoped local commit on master; no merge/push/publish/worktree/schedule changes. One local complete-slice commit contains clean/new own files plus exact already-applied source deltas only. Original dirty source prerequisites remain uncommitted.

Next: inspect actual Charter Flight front and movement callers, then fresh self-approved design/plan for complete up-to-two-spaces live acquisition including zero movement, legal paths, private resume/paid order and conservation. Agency Quarantine remains next separate ability; General12 stays closed until both and encounter-origin continuation are executable. No repeat Wireless/Delivery/Sanctuary/Cthulhu work.
