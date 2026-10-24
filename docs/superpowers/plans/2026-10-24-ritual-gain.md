# Ritual acquisition plan

Execute inline in current directory/branch. Spec: ../specs/2026-10-24-ritual-gain-design.md. Self-reviewed and self-approved by explicit automation authorization.

1. Add ritual-gain.test.ts: canonical descriptor, Acquire Assets purchase normal/cap/invalid Doom/awakening, owner/injection/replay/JSON, discard-only and empty deck recycling rollback. Observe RED.
2. Add exact descriptor to content and engine types/schema; purchase handler validates selected Ritual timing/track, retreats Doom then immediately discards, recycling only where required. Keep encounter Item/Weapon validation closed to immediate effects. GREEN focused tests.
3. Register new RitualGain real-room test: two peers, JSON and reconnect at purchase, owner rejection, public Doom/discard and private deck, replay. Run it.
4. One independent clean-context reviewer. Reproduce and fix important findings RED/GREEN. Sequential lint/typecheck/test/build; sequential default/Norman/Spell Playwright. Update docs; exact own patches with reverse checks; scoped local commit.

Review Focus: cap20/no movement event; invalid/missing Doom and awakening atomicity; empty-deck physical recycling; no trigger on Reserve refill/discard; restored owner-only purchase. All receive tests.

## Ledger
Baseline8b239d9; only index.ts/GameRoom.test.ts dirty and .superpowers untracked. Prior patches already applied, never reapplied. Baselines saved .superpowers/ritual-gain. Installed Vitest3.2.7, Colyseus testing0.18.5; cached pnpm10.28.0. General12/Ritual scans viewed. No unfinished iteration.

RED14/15 (12 product assertions plus two fixture errors); corrected deterministic context argument/ID fixture, then GREEN121/121 focused. Room first sandbox fetch failed; permitted loopback exposed test purchase over budget (real Akachi Influence2 versus Ritual cost3). Rebuilt packages during diagnosis, then used real Trish Influence3 and explicit command-error assertion; room1/1 passed. No production workaround for test fixture.

Final: fixed P2 Reserve vacancy after Ritual recycling — empty-deck Reserve count RED1/15 -> GREEN15/15; focused121/121. Independent clean-context reviewer inspected both scans and all engine2071 tests passed before fix, no other findings. Full content suite exposed old typed-effect count13; updated canonical Ritual assertion/count14. No deferred minors/rulings.

Final sequential lint5/5/typecheck5/5/test8/8 passed: engine2071/content166/protocol22/server347 (2 matching caches). Full build sandbox EPERM creating generated Nuxt .output/server/node_modules/pinia; identical permitted retry running. Exact own index/GameRoomTest zero-context patches reverse --check --unidiff-zero pass. Baseline hashes indexDD21AC3A0AD03201F9A17AAB7F6B35D8F500AA2DD8C0201709924F6F69F294D0; room564E2FE3CBF48914763E876C10A9CEEB2BD139383D2E719660FA204111E1D457.

Permitted build retry5/5 (4 matching caches). Default Playwright7/7 and Norman2/2 passed sequentially. Using verification-before-completion and finishing-a-development-branch with preauthorized local scoped commit; no worktree/push/merge/publish/schedule changes. All own changes reviewed; original dirty foundations excluded.

Next candidate: actual Sanctuary scan and existing physical Condition discard lifecycle for complete optional on-gain choice during acquisition. Inspect printed restrictions, Conditions with reverse effects/private backs and owner-only restored choices first; do not whitelist Services or enable General12 before all possible immediate rewards work. Delivery Service needs Item transfer including Artifacts and remains separate. No repeat Ritual/Weapon/Item/Artifact lifecycle/Cthulhu tasks.

Final Spell Playwright2/2 exit0 after default7/7 and Norman2/2. All gates complete. Logs .superpowers/ritual-gain/final-*. Only docs changed after final production checks. No unresolved review findings.
