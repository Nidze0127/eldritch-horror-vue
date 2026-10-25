# Service dependency correction implementation plan

> Use superpowers:executing-plans inline in the current branch/directory. One independent clean-context final reviewer. No worktree.

**Goal:** Replace the incorrect all-Services-complete handoff with a source-verified prerequisite map.
**Architecture:** Documentation-only audit of canonical content and both paid acquisition paths; no runtime behavior changes.
**Tech Stack:** Installed Colyseus0.18.5, Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0; cached pnpm10.28.0.
**Spec:** ../specs/2026-10-25-service-dependencies-design.md

## Global constraints
Keep General12 closed. Preserve dirty index.ts/GameRoom.test.ts and all already-applied historical patches. No new packages or broad support expansion. Scope is audit, not future gameplay implementation.

## Review focus
All seven Services, including the three with empty descriptors; both purchase paths; printed any-number Clues versus Item transfer; hidden physical Clue conservation versus public counts; encounter phase versus paid action completion.

### Task 1: Correct dependency inventory
Files: new architecture/service-dependencies.md; current architecture/delivery-gain.md, sanctuary-gain.md, ritual-gain.md; rules/base-game-assets.md.
Consumes: assets.generated.ts, assets.ts, sanctuary-gain.ts, delivery-gain.ts, encounter-item-rewards.ts and index.ts purchase/encounter/trade paths.
Produces: accurate status and next implementation contract; no new runtime interfaces.
- [x] Inspect actual General12/Charter/Wireless/Agency scans and canonical descriptors.
- [x] Reproduce live inert purchases with conserved canonical Assets using scratch probe.ts; record root cause, not a fix claim.
- [x] Write inventory and candidate Wireless slice; correct misleading current status links.
- [x] Independent review; resolve substantive factual findings.
- [x] Sequential lint/typecheck/test/build and default/Norman/Spell browser configs; inspect diff and unchanged source hashes.
- [x] Scoped docs commit and memory handoff.

## Ledger
Baseline17b5e2c. Initial dirty files: packages/engine/src/index.ts SHA256 d6bff2e306a744b3522133d1d8e1a278299fae20b5112d5a373da4a0f702641b; apps/server/test/GameRoom.test.ts SHA256201b77dbf1912715f31fa4c04f9b8e5d2a80c2e0d83b8ce83fabf26ea0c98ee7; untracked .superpowers. No unfinished iteration found in latest memory and Delivery journal.

Pre-flight: no new runtime interfaces. Ruling: audit before encounter implementation because actual content disproves the prior handoff's claim that all printed Services are implemented; cost is one audit iteration, benefit is avoiding inert random rewards. User explicitly authorizes self-review/self-approval; spec and plan self-approved. TDD applies to future runtime work, not a documentation correction. No production code edited.

Reproduction: .superpowers/service-dependencies/probe.ts executes ACQUIRE_ASSETS then purchase for Wireless, Charter and Agency using canonical catalog/conserved deck, deterministic five successes. Each returns ok with effects[], held:true, discarded:false, decision:null, actionsRemaining:1. This establishes the existing gap without altering runtime or pretending it is fixed.

Independent final clean-context reviewer: no actionable findings; verified all seven Services, both purchase paths, encounter guards, private physical Clue/public-count split and all four scans. Read-only review, no files changed. No review fixes or deferred minors.

Verification: sequential lint5/5, typecheck5/5, test8/8 (engine2115/content166/protocol23; server350 including real multiplayer). Initial sandbox server fetch-failed; identical permitted loopback retry passed, six cached tasks. Build5/5 (three cached). Sequential default Playwright7/7 and Norman2/2 passed; Spell result recorded below after completion. Source hashes still match initial values exactly. Full checks cover combined dirty workspace, not clean checkout without prerequisites. No own source patch needed, no historical patch reapplied.

Spell Playwright2/2 passed. Task1 complete: audit deliverables and verification complete; no gameplay implementation claimed. Next iteration must implement Wireless after its own design/plan and RED/GREEN. No push, merge, publication, worktree or schedule change.
