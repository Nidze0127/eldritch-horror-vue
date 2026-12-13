# Session readiness baseline — 25 October 2026

Scope: base game; repository inspection, not a newly executed gameplay certification.
Baseline HEAD: a66e856. Existing uncommitted engine and server-test changes are present.

Do not interpret scan coverage, descriptors, test counts or commit counts as executable rules coverage. Historical progress documents contain superseded statements. No defensible overall percentage of remaining effort has been measured.

## Rules and content coverage

Count distinct rule units within a named family, not physical duplicates. Report scoped execution separately from unrestricted support. Do not average these rows: units have different complexity and the inventory is incomplete.

| Family / scope | Implemented | Remaining | Evidence |
| --- | --- | --- | --- |
| Service purchase abilities | 6/7 (85.7%) | 1/7 (14.3%): Agency Quarantine | docs/architecture/service-dependencies.md; agency-purchase-guard.md |
| Typed Mythos printed effects | 17/51 (33.3%) | 34/51 (66.7%) | docs/rules/base-game-mythos.md; this does not certify every icon/Reckoning interaction |
| Spell kinds with scoped execution | 1/10 (10%) | 9/10 (90%) | packages/content/src/spells.ts: Feed the Mind only; physical supply and transcription are separate |

Other families (Assets, Artifacts, Conditions, investigator abilities, encounters and Mysteries) require a current per-rule inventory before assigning percentages. Neither artwork verification nor an effect descriptor proves complete execution across callers.

## Full-session acceptance gates

Use passed / partial / unverified. A gate passes only with an identified reproducible scenario and test evidence. These gates are not equal units of effort; never convert their count to a readiness percentage.

| Gate | Baseline | Required evidence to pass |
| --- | --- | --- |
| Multiplayer entry and recovery | Partial: existing lobby/sync/reconnect journeys; no new run in this audit | Chosen session configuration passes create/join/start, actions and recovery in target access environment |
| Complete setup for chosen configuration | Partial | All starting possessions, first Mystery entry effects and board setup execute without unsupported effects |
| Actions, combat and encounters | Partial | Included cards and possessions execute all branches, with correct interruption and restoration |
| Mythos and Reckoning | Partial | Included deck, ongoing effects and all applicable Reckoning categories complete, then start the next round |
| Mystery progress and victory | Partial: generic lifecycle exists; card-specific wiring incomplete | Actual gameplay satisfies three Mysteries and produces victory without developer grants |
| Defeat and loss | Partial | Applicable defeat, replacement, devouring, awakening/final rules and loss paths execute correctly |
| Complete browser session | Unverified | Multiple browsers finish a reproducible game without developer tools; pending decisions survive reconnect |
| Friends can access the game | Unverified | Target internet/LAN endpoint works from friends' devices for HTTP and WebSockets |

Full-session readiness is currently **not demonstrated**. A restricted session configuration must be explicit; it cannot silently skip unsupported cards or rules.

## Updating the baseline

For each completed change, record the affected family numerator or acceptance gate, its exact scope and evidence. Fixes that improve conservation, rollback, privacy or recovery count as reliability progress even when they add no card to a numerator. Keep them visible separately. Run the relevant checks before promoting execution or acceptance status.

This documentation-only audit did not run lint, typecheck, tests, build or browser sessions and changes no runtime behavior.
