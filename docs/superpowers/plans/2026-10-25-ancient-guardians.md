# Ancient Guardians implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline in current branch/directory.

**Goal:** Execute Ancient Guardians through the existing authoritative Mythos command.
**Architecture:** Typed content descriptor; existing Expedition validation and physical Monster spawn helper; Event-scoped transaction and standard completion.
**Tech Stack:** TypeScript, Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2, cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-25-ancient-guardians-design.md

## Global Constraints
No packages/worktree/push/merge/publish/schedule change. Preserve dirty foundations and unrelated untracked docs. Exact own already-applied patches only for index.ts/GameRoom.test.ts; reverse-check before commit. Combined-workspace validation.

## Review Focus
- Second spawn failure must undo first spawn and retained RNG inputs.
- Empty cup is a valid shortage; missing cup/Expedition is invalid setup.
- Spawn relocation and Curse semantics must remain those of the existing helper.
- Lead authorization, one version and stale/repeated commands must hold after JSON/reconnect.
- Public state must expose spawned instances and Expedition location, never cup/deck order.

### Task 1: content and pure engine RED/GREEN
Files: packages/content/src/mythos.ts, packages/content/test/mythos.test.ts; new packages/engine/test/ancient-guardians.test.ts; own delta packages/engine/src/index.ts.
Interface: existing executeCommand(state, lead, ADVANCE_MYTHOS, content, context): CommandResult; no new public API.
- [x] Add tests for canonical descriptor and count18, two/one/zero tokens, current site, relocation/Curse, unchanged Expedition, version, no input mutation, malformed setup before RNG, unauthorized/wrong cursor, JSON, unsupported second draw and deterministic retry.
- [x] Run package-cwd focused Vitest; expect missing effect RED.
- [x] Type descriptor/validate canonical mapping; reuse validated Expedition/spawn/transaction/completion; expect focused GREEN including adjacent suites.

### Task 2: real multiplayer
Files: new apps/server/test/AncientGuardians.test.ts; own registration delta GameRoom.test.ts.
Interface: existing room command envelope and internal fixture snapshot methods, no production server changes.
- [x] Two peers: restored setup, guest denial, deterministic server spawn, synchronized public instances, private pools/deck, owner reconnect and no replay; second unknown draw rejects atomically, retry succeeds.
- [x] Run real room tests; expect pass.

### Task 3: review and delivery
- [x] One clean-context independent reviewer checks spec, own diff and source scan; material findings RED/GREEN then fix.
- [x] Sequential pnpm lint, typecheck, test, build; sequential default/Norman/Spell Playwright.
- [x] Update rules/status and execution ledger; inspect diff, save and reverse-check exact own patches, scoped local commit; orient next independent verified gap.

## Execution ledger
BASE a66e856. No unfinished approved previous implementation. Prior automation repeatedly treated an Agency-only source gate as global; user explicitly directed continuing other work. Selected verified Ancient Guardians after inspecting alternative scans. Baselines copied byte-for-byte to .superpowers/ancient-guardians. Self-reviewed and self-approved. Task1 produces the descriptor/handler consumed by Task2; existing command/room interfaces unchanged, no conflict. Ruling: retain scratch evidence like prior iterations, rather than deleting it; user requires auditable applied patches and preserved foundations. No worktree per explicit instruction.

Task1 complete: content RED1/6 (descriptor absent), engine RED17/18 (unknown effect falls through to legacy Omen path, wrong error/no spawn). After localized handler/descriptor, first GREEN run94/95 exposed insufficient fixture RNG for physical Curse draw; inspected gainCondition draw and supplied its third token index, product unchanged. Final engine95/95 (18 new plus61 Mythos and16 Expedition), content6/6. Handler validates exact completed icon cursor and Expedition before RNG, then reuses physical spawn and completion inside existing checkpoint wrapper. No dormant primitive or new runtime API.

Task2 complete: sandbox real-room2 failed fetch; identical permitted-loopback retry2/2 passed. Canonical Cultist plus Cthonian relocation, restored physical Expedition deck, guest denial, retry after unknown second Monster, same deterministic IDs after rollback, owner reconnect, public synchronization and no hidden deck/cup disclosure. Server production unchanged; only test registration delta.

Independent fresh-context reviewer /root/review_ancient_guardians: no substantive findings; visually verified actual scan, ran engine18/18 and content6/6, both own patch reverse checks passed. Declined to judge: none. Final: minor (deferred): add a dedicated stale-envelope room assertion; current test deliberately sends current version after reconnect and proves repeated-command WRONG_PHASE rejection, while the existing unchanged production version guard and other room tests cover stale versions. No gameplay defect found; no second review or product fix needed.

Verification in progress: final lint5/5 (2cached), typecheck5/5 (1cached). Corrected stale Mythos readiness note from wholly non-executable to18 scoped Event effects/33 unsupported, retaining needs_review; no readiness promotion. Full suite, build and browser configs follow sequentially. Own patches are already applied and both reverse-check successfully; no patch applied twice.

Final verification, sequential: lint5/5, typecheck5/5, test8/8 (engine2192/content166/server360 fresh; protocol23 cached;2 Turbo tasks cached), build5/5 (3cached). Default Playwright7/7, Norman2/2, Spell2/2, sequential with no Nuxt overlap. Real-room2/2 additionally passed in Task2; localhost suites required permitted loopback. No unresolved failing checks. Existing Turbo no-output declarations, npm configuration, SDK handler and color/Vite plugin warnings are unchanged and non-failing. Logs retained under .superpowers/ancient-guardians.

Finishing-a-development-branch: user already selected current branch/directory and scoped local commit, forbidding push/merge/publish; no redundant menu or worktree operation. All own new files plus clean tracked deltas and exact own already-applied dirty-file patches form the commit; historical index.ts/GameRoom.test.ts foundations, .superpowers and both pre-existing untracked exec-plan docs remain outside it. Both reverse checks and diff whitespace check pass. Verification is of this combined workspace, not a clean checkout missing applied prerequisites. No schedule change.

Next iteration: audit actual Buying Information scan (mythos_green_01, author viewed while selecting this Event), Influence test/rerolls and physical Clue award before design. Other source-backed Mythos/Spell/Mystery slices remain legitimate alternatives. Agency's missing Monster rule evidence is a local gate only and MUST NOT cause repeated no-op runs while independently verifiable work remains. New dependencies must be justified from real code/rules, not bypasses or unused helpers.
