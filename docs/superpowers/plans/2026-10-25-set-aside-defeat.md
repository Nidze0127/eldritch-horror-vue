# Set-aside defeat implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline current directory/branch as explicitly requested.

**Goal:** Conserve defeated supported set-aside normal Monsters in both live defeat callers.
**Architecture:** Localize private pool routing at existing board-combat and T'tka defeat sites. Reuse current command cloning, reaction and completion infrastructure.
**Tech Stack:** installed TypeScript, Vitest3.2.7, Colyseus0.18.5, Nuxt4.5.2; cached pnpm10.28.0.
**Spec:** docs/superpowers/specs/2026-10-25-set-aside-defeat-design.md

## Global Constraints
No dependencies/worktree/push/merge/publish/schedule changes. Preserve historical dirty files; commit only own exact applied patches for those files. No Agency or new Monster admission, no cup RNG changes.

## Review Focus
- Existing set-aside supply retains multiplicity/order.
- Final reaction and simultaneous investigator defeat return exactly once.
- Surviving Monster and Epic never enter a normal/set-aside pool incorrectly.
- Owner JSON/reconnect preserves hidden pool and private decision.
- Replay/guest failure leaves input unchanged.

### Task 1: conservation RED/GREEN
Create packages/engine/test/set-aside-defeat.test.ts; modify own delta only in packages/engine/src/index.ts.
Interface: existing executeCommand and resolveCombatEncounter return CommandResult; no new exported API.
- [x] Public T'tka decisions and board combat tests assert exact private pool, no cup change, survivors/Epic, JSON, stale replay, simultaneous defeat and original-state immutability.
- [x] Run package-cwd Vitest; observe missing set-aside return RED.
- [x] Route defeated normal tokens using setAside to existing private pool key at both sites; GREEN plus neighboring suites.

### Task 2: live multiplayer
Create apps/server/test/SetAsideDefeat.test.ts; own registration delta in GameRoom.test.ts.
- [x] Two peers, private Bandages choice, JSON/reconnect, guest denial, final kill synchronization, exact supply and stale replay; run real room tests.

### Task 3: review and delivery
- [x] Fresh-context final reviewer, reproduce material findings RED and fix.
- [x] Sequential lint/typecheck/test/build and default/Norman/Spell Playwright.
- [x] Document corrected dependency/status, capture own exact applied patches, reverse-check, scoped local commit.

Self-review: contract and five focus cases map to Tasks1/2; no protocol additions required. Self-approved per explicit automation instruction.

## Execution ledger
No unfinished approved prior iteration. BASE d765c9d. Dirty originals copied byte-for-byte into .superpowers/set-aside-defeat before editing. Systematic root cause: both MONSTER_DEFEATED sites condition the only return on !setAside, then remove the board instance; no alternative pool destination. Existing tests prove only cup exclusion. This is the audit's necessary physical-return prerequisite, now exercised by existing callers rather than a dormant helper.

Task1: RED5/9 after replacing an invalid negative-damage survivor fixture with a valid tougher target; GREEN43/43 including neighboring Artifact/combat/prevention suites. Two localized pool-routing changes, no new API/RNG. Task2: sandbox fetch-failed, permitted loopback retry reached fixture assertions. Corrected canonical Jim/Cthonian dice count3 (Will modifier-1), public monsters JSON representation, and existing pending-defeat stale error INVALID_DEFEAT. Product unchanged by fixture corrections. Final real-room2/2 with both prevention and simultaneous defeat. Own exact already-applied zero-context patches captured and reverse --check --unidiff-zero passed. No patches reapplied.

Independent clean-context final reviewer: no important correctness findings; focused37/37 and both own patch reverse checks passed. Minor wording observation: page8 groups defeat/discard under return rather than explicitly defining defeat as discard; clarified source paraphrase only, no behavior change. Final: minor (deferred): a dedicated multiple-prevention-holder chain regression would strengthen coverage; single final Health reaction and existing prevention suite pass, no defect found. No second review requested.
Sequential lint5/5 and typecheck5/5 (3cached each), test8/8 (6cached on permitted-loopback retry; engine2174 fresh initial, server358 fresh retry; content166/protocol23 cached), build5/5 (4cached). Initial full sandbox server tests failed fetch, identical permitted loopback retry passed. Logs in .superpowers/set-aside-defeat. Browser configs pending, sequential with no Nuxt overlap.

Final browsers sequential: default7/7, Norman2/2, Spell2/2; no Nuxt overlap. All approved tasks complete. Finishing-a-development-branch: retain current branch/current directory, create only user-authorized scoped local commit; no push/merge/publish or schedule changes. Preserve audit logs instead of deleting plan workspace, consistent with automation history; no worktree cleanup needed. Stage only current tests/docs and exact already-applied source patches, historical dirty originals excluded. Final diff whitespace and reverse checks passed. Verification covers combined workspace, not clean checkout without historical patches. Next: remaining Agency damage/reaction vertical slice requires actual Monster rule evidence, immunity/conditional toughness/Mystery and private parent continuation; the live set-aside return defect is now closed and must not be repeated.
