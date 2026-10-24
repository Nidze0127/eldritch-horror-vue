# Ruby ability implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans inline.

**Goal:** Complete Ruby's printed once-round payment for one additional action.
**Architecture:** Exact content effect, separate runtime-validated intent, atomic pure engine transition, existing card-usage projection and inventory UI.
**Tech Stack:** Installed Vitest3.2.7, Colyseus0.18.5, TypeScript; pnpm10.28.0 shim. No dependency changes.
**Spec:** `docs/superpowers/specs/2026-10-24-ruby-ability-design.md`.

## Global constraints

Current branch/directory, no worktree. No push/merge/publish/schedule edits. Preserve unrelated `.superpowers/` and earlier applied patches. Full scope covers Ruby's ability, not Research8 Sea activation or general held-Artifact encounter applicability.

## Review focus

- Forged descriptor/source: reject before payment and preserve state.
- Restored usage: same physical card cannot be reused; actual next round clears usage.
- Extra action does not erase performedActions or spend an ordinary action.
- Last Sanity cannot pay; ordinary loss prevention never refunds cost.
- Another client, stale version, pending resolution or room must not affect availability.

## Task1: content/protocol/engine RED→GREEN

- [x] Add `packages/engine/test/ruby-ability.test.ts` plus protocol tests; observe failure with package cwd Vitest.
- [x] Add canonical effect in `packages/content/src/artifacts.ts`, engine GameContent descriptor, strict protocol ability command/event, exact support and transition in `packages/engine/src/index.ts`. Reuse common timing guards; validate unique Ruby physical source/catalog and Sanity>1. Add1 actionsRemaining, spend1 Sanity, record card use, retain turn/performedActions, emit explicit event.
- [x] Focused engine Artifact suites and protocol/content tests green; test real next-round reset and named gain with malformed supply.

## Task2: multiplayer and UI

- [x] Add `apps/server/test/RubyAbility.test.ts` registered from GameRoom.test.ts. Real room uses canonical catalog; test two clients, JSON restoration, version/error paths, invalid source and separate room isolation. Run focused Mocha.
- [x] Add Ruby ability button in existing Artifact tray, disabled for canonical common turn guards, Sanity<2 and used physical card. Keep Tome action controls separate.

## Task3: finish

- [x] One independent reviewer with clean context; material findings get failing regressions and fixes.
- [x] Sequential lint/typecheck/test/build; then default/Norman/Spell Playwright configs sequentially. Inspect exact output.
- [x] Document implementation/limits, review diff, scoped commit, automation memory and next orientation.

## Approval and execution ledger

Self-reviewed and approved under user delegation. Reading every supportedArtifact caller and both Artifact scans completed before design. No unfinished iteration found: latest journal complete; three subsequent integration commits incorporated prior foundations. No product changes yet. Local verification logs will live in `.superpowers/ruby-ability/`.

- Task1 complete: initial engine RED13/21 (unsupported descriptor/gain, ability fell through to turn end), protocol RED1/22. GREEN21/21 plus98 focused Artifact regressions. Added restored active-test case RED1/22: global common action guards did not reject an activeTest without pendingDecision. Narrow Ruby guard fixes this; GREEN22/22,105 focused (concurrent search test additions included).
- Task2 complete: real-room2/2 with loopback escalation after sandbox `fetch failed`. Owner payment/action count, two-client projection, source duplication, malformed price, stale replay, JSON restore, round reset, room isolation. UI button added and dedicated browser fixture/config covers keyboard activation and reload. No production server/schema change.
- Ruling: concurrent Artifact-search changes appeared during execution after clean baseline. Preserve them; named Ruby gain test supplies their new EngineContext and expects unavailable search success without reward. Shared source deltas are captured as exact already-applied Ruby patches, reverse --check passed. No reapplication. Final checks describe combined working tree, not a clean checkout of concurrent prerequisites.
- Ruling: dedicated Ruby browser config uses separate tests/ruby-e2e directory so default config needs no unrelated edit. It runs after the required default/Norman/Spell configs under the same sequential Nuxt lock discipline.
- Lint5/5 passed. Independent fresh-context reviewer dispatched; remaining final checks running sequentially.
- Final independent clean-context reviewer `/root/review_ruby`: no actionable findings; visually checked Ruby scan and ran22/22 engine tests. No repair pass required.
- Final sequential verification passed: lint5/5, typecheck5/5, test8/8 (engine1725/content166/protocol22/server314), build5/5. Turbo reused all8 test task caches containing current Ruby22 and room2 tests; direct focused runs independently passed. Playwright configs default7/7, Norman2/2, Spell2/2, new Ruby1/1 ran sequentially and passed. Existing Nuxt plugin/annotation, NO_COLOR and SDK offline-test warnings are nonfatal. Own build succeeded; another concurrent build briefly collided with its own generated output, so that iteration waits until these browser runs finish. No product workaround.
- Exact own shared-source patches reverse --check passed again after verification. Scoped commit contains only own clean/new files and already-applied patch artifacts; shared dirty index/GameRoom test and all concurrent Artifact-search files remain outside it. No schedule, push, merge or publication change.
- Next orientation: verify actual Cthulhu8 Sea crop and integrate Ruby reward into Research parser/binding, recursive preflight and restored ambush continuations using completed named post-search shuffle and this complete ability. Do not relax generic held-Artifact applicability or mark readiness complete. Grotesque Statue remains a separate on-gain/prevention dependency.
