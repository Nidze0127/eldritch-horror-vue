# Lightning Gun Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans inline. Steps use checkbox syntax.

**Goal:** Execute both Lightning Gun printed abilities with durable private reactions.
**Architecture:** Pure engine helpers for exact source/combat contribution and action binding; existing authoritative command, prevention, lifecycle and return transitions.
**Tech Stack:** Installed Nuxt4.5.2,Vitest3.2.7,Playwright1.63.0,Colyseus testing0.18.5,pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-26-lightning-runtime-design.md

## Global Constraints

Current branch/directory, no worktree/dependencies/push/merge/publish/schedule change. Preserve dirty historical originals; commit only exact own already-applied patches for index.ts/GameRoom.test.ts. Baselines copied into .superpowers/lightning-runtime. Previous same-chat documentation ruling belongs to this work; no runtime admission until both abilities work.

## Review Focus

- Lethal actor cannot cancel original-space target loss or advance seat twice.
- Restored owner choices cannot substitute source/target or erase/repeat loss.
- Sword/Gun dice use highest Item bonus; ordinary tests get no combat benefit.
- Unsupported target rejects whole action before resource/RNG change.
- Trade retains component use; independent possession gates stay conservative.

### Task 1: Full engine/protocol/content vertical slice

Files: new packages/engine/src/lightning-gun.ts, packages/engine/test/lightning-gun.test.ts; modify index.ts,encounter-assets.ts,content artifacts.ts,protocol index.ts.
Interfaces: hasLightningDefinition(content):boolean; hasUniqueLightning(state,player,content):boolean; combatWeaponSource(state,player,content):string; combatItemBonuses(state,player,content,skill):number[]. Private LightningActionCheckpoint uses MythosLossCheckpoint plus schema/player/binding. Action dispatch remains executeCommand; no public direct damage API.
- [x] Add behavior tests and run package-cwd Vitest; observe missing action/descriptor/bonus failures.
- [x] Implement exact source, both combat contributions/bindings, complete all-target action with ordinary prevention and restore guards.
- [x] Expand targeted regressions for all acceptance classes, run focused Sword/prevention/Artifact suites, then typecheck.

### Task 2: Multiplayer and browser

Files: new apps/server/test/LightningGun.test.ts, test/fixtures/lightning-gun-server.ts,tests/lightning-gun-e2e/lightning-gun.spec.ts,playwright.lightning-gun.config.ts; modify apps/web/app/app.vue. GameRoom.test.ts admission list only if existing fixture requires it, capture own patch.
Interfaces: existing command/pendingDecision schemas and generic private choice UI; action tray sends USE_ARTIFACT_ACTION.
- [x] Real two-peer tests verify action outcome/private colleague choice/JSON/reconnect/stale and combat dice.
- [x] Browser verifies actual Gun action/public target damage and passive label.
- [x] Run tests and fix implementation/fixture failures by diagnosed cause.

### Task 3: Review, checks, scoped commit

- [x] One fresh-context reviewer; reproduce substantive findings as RED and fix GREEN.
- [x] Sequential pnpm lint,typecheck,test,build; actual multiplayer and serial default/Norman/Spell/Lightning configs. Record failures/cache honestly.
- [x] Update status/docs; review scoped diff; create exact already-applied own patches for historical dirty originals; reverse --check.
- [x] Scoped commit and memory with next iteration orientation.

## Execution ledger

Pre-flight: Task2 consumes Task1 descriptor/command/checkpoint; same IDs and continuation required. Task3 validates combined workspace, not clean checkout lacking applied foundations. Self-review found no missing acceptance task; self-approved under explicit user authority. RED/GREEN evidence and deviations follow here.

Task1 GREEN: initial RED10/14, then14/14. Expanded61/61 includes physical counterfeit target RED1/1 before complete targeted physical-copy validation. Sword68/68; focused168/168 before last5Gun cases. Root lint initial5/5. Existing preflight guards deliberately keep Asset prevention in named ambush closed; corrected test to use reroll there and Bandages board reaction. A malformed activeTest test stub lacked dice/usedAssetIds; fixed fixture to represent serializable state. Neither diagnostic required product guard weakening.
Task2 live4/4 permitted loopback (sandbox initial fetch-failed), browser initialRED1/1 missing Gun UI; after action tray changeGREEN1/1. Code unchanged between RED and GREEN except intended UI controls.
Ruling: existing tradeBundleSchema supports Asset IDs, not Artifact IDs. No broad Artifact trading feature added. Tested physical component ledger across authoritative ownership transfer and round reset instead; the acceptance is component accounting, not invented network trade support. Cost if wrong: no newly enabled Artifact trade route, explicitly documented.
Ruling: non-special supported Monster count is required and targeted physical copies must match catalog across board/cup/set-aside. Corrected invalid test fixture with duplicate DeepOne board instances and StarSpawn simultaneously on board/in cup; the real source has one of each. Counterfeit-targetRED ->GREEN proves this source validation.

Final independent review: sole fresh-context reviewer /root/review_lightning_runtime found no actionable regressions in own delta, excluding historical foundation by preserved baseline. Independently ran129/129 (Gun61 +Sword68). No reviewer edits; no deferred findings or second reviewer.

Final root sequence: lint5/5 fresh, typecheck5/5 fresh, test8/8 fresh (engine2714,content167,protocol24,server403), build5/5 (3cached, web/server fresh), all exit0. Full server suite includes the4new live Gun action/combat cases. No source edits after this sequence. Initial sandbox focused multiplayer fetch-failed; unchanged permitted run4/4 passed. Browser RED missing tray action, GREEN1/1 after UI implementation. Targeted final173/173. Logs .superpowers/lightning-runtime.

Exact historical baseline hashes: index.ts30A3D4D41166DD35677A71C9FEC1D66CE1C24EA5FA82A37B433E8F463EF7E07E; GameRoom.test.tsB69A5FB6C029627F56420DB183F91686EB93D596CA11A8B1C1EF74140604D8D8. Only own cumulative runtime deltas captured as docs/superpowers/patches/2026-10-26-lightning-runtime-{index,GameRoomTest}.patch; ordinary reverse --check0for both. They are already applied, NEVER apply twice. Trimmed blank leading context at two index patch hunks and adjusted offsets/counts to preserve standard reverse applicability without stored-patch whitespace warnings. No gameplay changes. These checks validate combined dirty workspace, not an isolated checkout lacking historical prerequisites.

Ruling: preserve this plan's verification logs and exact before-images because own source delivery depends on a historical dirty foundation; do not delete recovery evidence. Foreign .superpowers/two exec docs untouched. The previously dirty lightning-gun-dependencies.md human-ruling edit is outside this runtime commit and remains byte-identical to this iteration's before-image; committed runtime status/spec independently record that same confirmed ruling. No push/merge/publish/worktree/dependencies or schedule change.


Final serial browser verification: default7/7(50.3s),Norman2/2(23.6s),Spell2/2(27.5s),Lightning1/1(20.2s), all exit0. No retries/config or timeout changes. Task1/2/3 verification and review complete. Scoped commit identity and memory completion are recorded after successful commit. Next candidate: Gate Box complete dependency audit from actual scan and existing Other World test/close-Gate hooks; do not repeat Sword/Lightning or old Flute/Wraith source questions.
