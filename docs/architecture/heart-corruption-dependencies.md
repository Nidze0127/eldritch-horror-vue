# Heart of Corruption: Artifact acquisition dependencies

Historical audit: this document records its original five-Artifact admission boundary. Subsequent Necronomicon, Pallid Mask and Sword implementations bring admission to 8/14; see docs/architecture/sword-combat.md. Green05 remains closed with six unsupported Artifacts.

This audit follows the reference-status orientation; it implements no gameplay. The author viewed `apps/web/public/cards/mythos/mythos_green_05.webp` and `apps/web/public/cards/artifacts/necronomicon.webp`. Green05 says: the Lead gains one Artifact, then rolls one die; on 1 or 2 loses two Health and two Sanity. Necronomicon says: Action, test Lore; on success may spend one Sanity to gain two Spells.

## Existing acquisition and admission

`packages/engine/src/index.ts` has two actual Artifact acquisitions:

| Path | Current semantics and boundary |
| --- | --- |
| `gainNamedArtifact` | Pure `validateNamedArtifactGain`, complete physical supply validation, recycle empty deck, named search including remaining discard, post-search shuffle, acquisition, Statue five-Clue on-gain only when acquired from deck. Unavailable search shuffles without reward. This is not a random top draw. |
| `finishRestTest` | Successful Puzzle Box test discards the Box, recycles if needed, draws the top Artifact, recycles again and executes Statue deck on-gain. The command's working copy keeps failure atomic. `validatePuzzleBoxTest` runs on acceptance/resumption and refuses unsupported top cards, or any unsupported potential recycled draw; no search past them. |

`artifact-lifecycle.ts` accounts for deck, discard, living and defeated holdings. `recycleArtifacts` shuffles discard only into an empty deck, using injected context. Held and defeated cards are not searchable supply. Existing helpers and on-gain behavior are reusable, but there is no complete live generic random Artifact reward caller for green05. Extracting an uncalled raw draw helper alone would not complete a necessary live prerequisite.

The six `supportedArtifact` callers remain: named gain, Puzzle Box carried applicability, Puzzle Box next draw, Tome source validation, carried Artifact test applicability, and Ruby ability. This predicate admits five IDs: Statue, Ruby and three implemented Tomes (T'tka Halot, Cultes des Goules, De Vermis Mysteriis). It is not a dispatcher for arbitrary printed effects. `supportsEncounterArtifacts` and other possession applicability guards are separate boundaries.

The fourteen-card canonical catalog in `packages/content/src/artifacts.ts` leaves nine IDs outside this admission boundary: Sword of Saint Jerome, Lightning Gun, Pallid Mask, Flute of the Outer Gods, Necronomicon, Gate Box, Glass of Mortlan, The Silver Key and Mi-go Brain Case. Their transcribed text is not executable support. Do not filter a random reward to the five admitted IDs, silently skip unsupported cards, or claim all fourteen acquisitions work because conservation/recycle works.

## Why the order matters

A Statue drawn by green05 gains five physical Clues before the die and loss, potentially enabling its once-round self prevention. Ruby, Tome and Necronomicon Sanity payments are costs, not preventable ordinary loss. Existing `mythos-prevention.ts` machinery and the From Bad to Worse/Tide of Despair continuations show how to retain simultaneous loss and owner choices, but none is a ready-made green05 continuation. A full future Event must retain its source and completion cursor through post-gain RNG, reactions, defeat, JSON and reconnect; never reroll or repeat the gain on resume. A failure after gain must roll back the containing command.

## Next complete prerequisite: Necronomicon action

Recommend implementing the complete Necronomicon action as a bounded live step toward the full Artifact family. It is not sufficient by itself to enable green05. Its actual front matches existing Tome timing and optional payment. `spells.ts` already supplies physical random gain, bottom draw, duplicate-kind return/retry, exhausted/no-new-kind handling, conservation, defeated holdings and public-front projection. Do not recreate those rules or expose physical copies/backs.

The next design must cover all of these together:

- Exact canonical Necronomicon descriptor, restricted command schema, `validateTomeAction`, every restored/reroll/payment binding, supportedArtifact applicability and the Artifact tray button. The current protocol enum and tray admit only the three existing Tomes; ID admission alone is incomplete.
- Lore test/rerolls, success-only optional payment, failure/decline/unaffordable payment completing exactly one component action, and the existing per-source action limit/reset. The Sanity payment cannot open Statue prevention.
- Two calls to `gainSpell(..., { type: "random" })` using the first result's inventory for the second. Pay once, preserve event/state-version semantics, retain the Artifact, and propagate failure atomically without consuming cost, an action, a first gain or the pending decision. Do not assume `finishSkillTest`'s current event-only return can propagate gain failures; Puzzle Box's CommandResult finalizer is a relevant precedent.
- Exact complete Spell inventory validation and no repeated kind, including a duplicate bottom card, one remaining unowned kind, no available unowned kind, exhausted supply and invalid second-draw shuffle. Preserve all current held-Spell/applicability guards outside this action.
- Owner/stale/foreign command denial, restored active test/payment, public hidden-copy filtering, real two-peer action/reconnect with production context, and browser action flow. `GameRoom` currently selects full randomness for Artifact actions/tests/payment, but this must be exercised, not assumed sufficient.

Required future RED cases must reach the missing action behavior rather than fail only on a malformed fixture. A full next design/plan and RED/GREEN implementation remain outstanding. This audit makes no Mythos/readiness promotion: Mythos28/51, all24 Cthulhu Research sections already bind. Pending green09/yellow19 rulings remain independent. Do not repeat this audit without changed evidence; proceed to the complete action if its design confirms these boundaries.

Verification of these documents uses the combined dirty workspace. Historical source foundations and their already-applied patches remain outside this iteration's commit; never reapply them.

## Subsequent implementation

The complete Necronomicon action is tracked in [necronomicon.md](necronomicon.md). The audit above records the pre-implementation boundary; admission is now six of fourteen Artifacts, with eight other printed effects still unsupported. Heart of Corruption remains closed. Its two fallible gains occur in the optional-payment CommandResult handler, so the existing event-only test finalizer requires no conversion.
