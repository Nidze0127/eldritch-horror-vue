# Pallid Mask dependency audit execution plan

Spec: docs/superpowers/specs/2026-10-26-pallid-mask-dependencies-design.md

Execution: inline in the current directory/branch. BASE bc230d1. Self-reviewed/self-approved under the user's explicit authorization.

## Invariants

Server authority; pure engine; hidden inventories private; no runtime admission; Artifacts6/14, Mythos28/51, Cthulhu24/24; no packages/worktree/push/merge/publication/schedule changes. Historical applied patches must never be applied again.

## Review Focus

1. Optional encounter choice must not turn into forced bypass or remove actual Monsters.
2. Location/Research eligibility and Other World start/restoration have distinct guards.
3. A holder's passive is not a co-located aura and does not cancel generated ambushes.
4. Losing/discarding the Mask during an already selected encounter must not retroactively make the original selection illegal.
5. Existing Spell-test irrelevance is not proof of complete acquisition/encounter support.

## Task 1: Produce the integration map

Files: create this plan, the spec and docs/architecture/pallid-mask-dependencies.md. Runtime files are read-only.

Interfaces: consumes actual Artifact scan, canonical catalog, engine entry/continuation helpers and public app controls; produces a documentary map and a next-slice regression matrix.

- [x] Read predecessor status and final turn, memory, AGENTS/CODEX, relevant architecture docs, working diff/status/log and installed versions. Expected: predecessor idle/completed with scoped commit and memory; no unfinished implementation.
- [x] Inspect the actual front, six admission callers and separate encounter/Spell/combat/client guards. Expected: each claimed boundary exists in current source.
- [x] Write the audit and self-review against the source. Expected: no claim that Pallid Mask or generic random Artifact gain works today.
- [x] Run final checks in strict sequence with .superpowers on PATH: pnpm lint, pnpm typecheck, pnpm test, pnpm build; then fresh real multiplayer tests and three serial Playwright configs. Expected: successful exits; distinguish Turbo cache hits from fresh suites.
- [x] One clean-context reviewer reads three documents and source boundaries. Expected: no unresolved substantive finding; fix documentary errors before completion.
- [x] Compare original foundation hashes, staged diff/check and exact file list; scoped commit. Expected: only three new documents, no own source patch needed. Write memory and next candidate.

## Journal

2026-10-26: predecessor 01a1776a-bf19-7473-bcd4-37b3cf382cbb is idle, final turn completes bc230d1 and memory. Original dirty foundations: index.ts SHA256252E140695139D2B240A8D3CEAFE377357261B8488251C855A581C3A51A45EEF; GameRoom.test.ts SHA256ECA94D8ED92E4D3D76D9AFF9F362377EA24BF24F8AAB977E6168840E0902F098. Existing untracked .superpowers and two exec-plan documents excluded.

Installed Nuxt4.5.2, Vitest3.2.7, Playwright1.63.0; pnpm pinned/cached10.28.0. Server manifest uses Colyseus0.18 family; no framework API is changed. Exact installed server versions recorded with verification logs.

Task1: documentary source audit complete. No implementation or runtime RED/GREEN claimed. Selected a complete subsequent passive slice rather than partial ID admission; this is the iteration's explicit scope, not a runtime blocker or new question for the user.

Resumed 2026-10-26: previous scheduler chat 01a1777d-0fd0-78d3-8280-c1d2bc22c386 reports systemError/model capacity, but its three audit documents and logs persisted. No active Node processes or active predecessor chat; resumed its unfinished audit rather than starting another. Root lint5/5, typecheck5/5, test8/8, build5/5 rerun sequentially: ALL Turbo cache hits, no fresh underlying suite claim. Standalone SetAsideDefeat module registered zero tests; excluded as evidence. Correct real two-peer Patrolling selection in GameRoom.test.ts: sandbox fetch failed, identical permitted loopback retry2/2. Sole clean-context reviewer /root/review_pallid found no substantive issue; corrected minor documentary helper name validatePuzzleBoxTest. Reviewer declined unrelated dirty foundations, runtime implementation/tests and unrelated rule questions; author makes no such claims. No runtime RED/GREEN required for docs-only output. Fresh serial browser checks pending.

Final recovery 2026-10-26: predecessor 01a1778f-609e-7132-a743-35032a61297f failed at usage limit after serial browser checks, before commit/memory. Subsequent scheduler attempts also failed; no active predecessor remains. Verified persisted browser exits: default7/7 (32.3s), Norman2/2 (16.3s), Spell2/2 (18.8s); these are predecessor evidence, not rerun in this recovery. Verified real-room2/2 log and sole review record from predecessor. Re-executed root lint5/5, typecheck5/5, test8/8, build5/5 strictly sequentially in recovery, all Turbo cache hits. Both historical source SHA256 hashes still match the baseline recorded above. Reviewed three documents and working diff; no runtime edits or new reviewer. Closing only this existing audit. Next: full Pallid Mask passive implementation spec/plan and RED/GREEN from the integration map; no further dependency audit needed.
