# Grotesque Statue: verified dependency boundary

This is an audit of the current combined workspace at 2026-10-24, following Research Ruby (8467c60). **Statue is still unsupported; Cthulhu remains 23/24.** No runtime behavior changes in this audit. The architecture below separates existing mechanisms from the proposed next implementation.

## Printed card and existing Clues

The actual `apps/web/public/cards/artifacts/grotesque_statue.webp` was visually read: when gained **from the deck**, gain five Clues; once per round, the holder may spend one Clue to prevent **all Sanity loss from a single effect**. Crop SHA256: `5f08d44dae27c51f66fe8f416bad0e93a32e9198da4875af7296755931d552b3`. Canonical transcription is in `packages/content/src/artifacts.ts`; no executable Statue descriptor exists.

`gainCluesFromPool` already gains available physical tokens, recycles the faceup discard when needed, updates private holdings/counts and emits the actual gained amount. It stops when pool and discard are exhausted. `clue-spawn.test.ts`, "gains only available physical Clues and recycles discards when needed", covers that behavior. A second generic Clue-gain primitive is unnecessary. This audit does not certify every malformed inventory or RNG boundary of that function.

Future deck-gain integration must invoke it once for amount five, preserve conservation, and roll back the whole acquisition on failure. Holding a previously gained card or loading its JSON snapshot must not gain five again. No current Artifact transfer path is being added.

## Acquisition and support audit

There are two current physical acquisition sites in `packages/engine/src/index.ts`; both emit `ARTIFACT_GAINED` after changing holdings:

| Current site | Current behavior | Requirement before Statue admission |
| --- | --- | --- |
| `gainNamedArtifact` | Pure preflight; named physical search; shuffle remainder, including unsuccessful search; add found card | Execute on-gain exactly once only when found in deck, atomically with search and shuffle |
| `finishSkillTest`, `rest_asset` branch | On successful Puzzle Box test, discard Box and take top Artifact without a named-search shuffle | Execute same on-gain rule after actual top draw; roll back Box cost/draw if on-gain fails; retain remaining Rest continuation |

All six `supportedArtifact` call sites were inspected:

| Caller | Why Statue cannot be enabled there yet |
| --- | --- |
| `validateNamedArtifactGain` | Admitting an ID would allow acquisition before complete printed effects |
| `validatePuzzleBoxTest`, carried cards | A restored or carried Statue needs valid supported effects and physical identity |
| `validatePuzzleBoxTest`, next card | Must preflight the exact future deck gain, including its on-gain dependency |
| `validateTomeAction` | Validates the Tome source; Statue must not become a Tome action |
| `validateArtifactTestAssets` | Carried-card applicability must distinguish a loss reaction from a test modifier |
| `USE_ARTIFACT_ABILITY` branch | Ruby-specific Sanity payment/additional action; Statue must not reuse Ruby intent or descriptor |

The predicate is an admission boundary, not an on-gain dispatcher. Research parsing still rejects Statue. Existing encounter/ambush held-Artifact guards are separate and remain closed. Broadening those guards is not part of this audit.

## Ordinary loss and caller continuations

`damageInvestigator` applies loss and defeat synchronously. It has no context parameter or serializable prevention continuation. Returning a pending choice alone would not make its callers safe: they currently continue their own effects immediately.

| Existing path into `damageInvestigator` | Relevant continuation consequence |
| --- | --- |
| `resolveCombatEncounter` | Current monolithic combat has already calculated Strength and Monster damage before applying combined losses; its carried-possession guard rejects Assets only, not Artifacts. Statue admission therefore requires a caller-safe combat loss reaction too; do not assume ambush Artifact guards protect this path |
| `continueMythosDamage` | Torn Asunder supplies Health only; no Statue Sanity reaction is needed for this call |
| `continueFromBadToWorse` | Ordinary Health/Sanity loss precedes Clue discard and the next investigator; a pending reaction must not discard Clues or advance early |
| `applyLocationEncounterEffects`, `ambush_horror` | Horror loss precedes Strength; current held-Artifact guards remain a boundary |
| `applyLocationEncounterEffects`, ordinary effects | Existing encounter queue can suspend before loss; encounter-only coverage is not global Statue support |
| `continueLocationEncounter`, ambush result | Health-only loss; no Statue Sanity reaction for this call |
| `RESOLVE_DECISION`, That Which Consumes / Heat Wave / Unexpected Betrayal | These damage calls are Health-only; do not add irrelevant Statue decisions |
| `RESOLVE_DECISION`, Tide of Despair | Choosing to lose Health and Sanity applies simultaneous ordinary loss, clears its current choice, then advances its caller; a nested reaction must retain that progression |

Current supported Condition back execution does not introduce another direct `damageInvestigator` caller. This is an inventory of current code, not a promise that future Condition effects need no prevention integration.

The existing `encounterDamagePreventions`/`damage_reaction` mechanism supports discardable Bandages/Whiskey from living investigators on the same space. It records per-source declines, keeps owner decisions private, supports JSON restoration and applies remaining Health/Sanity simultaneously after reactions. See `docs/rules/base-game-assets.md` and `packages/engine/test/encounter-prevention.test.ts`. Statue differs: its holder pays a physical Clue, retains the Artifact, prevents the entire Sanity part, and spends a per-round limit. It is not a colleague aura or a discardable Asset.

Ruby, Tome and Norman Sanity payments are costs, not ordinary losses; they must not open Statue prevention. The existing optional-encounter cost guards must not be removed by calling a loss reaction for every negative Sanity number. Recovery and defeat/replacement resource assignment are also not preventable loss events.

## Concrete next implementation slice (proposed, not implemented)

The necessary prerequisite is a **live ordinary-loss continuation**, starting with one existing supported caller, not an unused raw calculator or immediate Statue whitelist. A bounded first implementation can make **From Bad to Worse's existing Whiskey prevention** interruptible through the shared loss checkpoint, thereby exercising real multiplayer ownership and resume semantics before admitting Statue. The printed Whiskey applicability and current Mythos source must be reverified before design; this audit does not approve its implementation or assert it currently works outside encounters.

That slice must retain the original Mythos card, current investigator, simultaneous Health/Sanity amounts, post-loss Clue discard and remaining investigator order in server-private JSON state. Account for eligible Bandages as well when the same printed effect causes Health loss; adding Whiskey must not silently bypass another applicable source in the new checkpoint. It must leave all other callers on their existing paths until individually integrated. This produces a used, testable dependency rather than a dormant primitive. Do not make its completion conditional on enabling Statue or changing combat/awakening coverage.

Then integrate the remaining reachable ordinary Sanity-loss callers, including ordinary board combat (which currently has no carried-Artifact guard), both actual deck-gain sites, exact Statue descriptors and its once-round physical payment. A combat reaction must respect Horror-before-Strength timing and must not simply suspend after the monolithic calculator has already rolled Strength. Only after those effects are complete should the last Research section be designed and enabled. Keep Cthulhu readiness unchanged throughout these prerequisites. Alternative designs are possible; the minimal requirement is caller-safe, serializable loss suspension before effects/defeat, not a specific new public command.

Required future regression matrix:

- One effect with Health and Sanity: prevention preserves simultaneous remaining damage and correct defeat causes; lethal Sanity can be prevented before defeat.
- Accept/decline: owner only, exact original physical source, physical Clue payment for Statue, all Sanity rather than a fixed amount, Artifact retained, no payment/limit on decline.
- JSON restoration: no repeated draw, five-Clue gain, payment, damage, post-loss discard or caller advancement; stale/foreign/duplicate decisions reject without mutation.
- Round usage persists across snapshots and resets at the real round boundary; separate effects in one round cannot both use Statue.
- Named search found/unavailable, post-search shuffle, Puzzle Box success/failure, exhausted Clue supply and on-gain rollback.
- Ordinary loss versus Ruby/Tome/Norman/optional payment; zero-Sanity-loss and Health-only events never prompt for Statue.
- Real two-peer private decisions, reconnect/restore and hidden supplies; sequential default/Norman/Spell browser checks.

## Scope and evidence limits

No packages, code, network payloads, supported IDs, physical pools or schedules changed. The two pre-existing dirty source files contain already-applied prior Ruby/search/Research patches. Verification of this workspace includes those prerequisites and must not be reported as a clean-checkout result. The audit and its test ledger do not complete Statue, Whiskey outside encounters, or Cthulhu3 Sea.
