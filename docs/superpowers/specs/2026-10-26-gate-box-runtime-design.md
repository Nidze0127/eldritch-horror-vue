# Gate Box complete runtime design

Status: implemented and verified in the continuation recorded by the matching plan (2026-10-27 local date). Original design was self-reviewed and self-approved under the automation instruction. Baseline: 7742d7d plus preserved historical dirty prerequisites. The completed dependency audit is docs/architecture/gate-box-dependencies.md; do not repeat it.

## Intent and source

Execute both printed Gate Box abilities before admitting the Artifact through conserved acquisition. Author re-viewed apps/web/public/cards/artifacts/gate_box.webp: same-space investigators roll one additional die for tests during Other World Encounters; only the holder closing a Gate during such an encounter gains one Clue. There is no action, on-gain reward, payment, limit, or optional timing. The card is an Item — Magical.

Server owns state and decisions. Engine stays pure TypeScript. No packages, new network intents, worktree, publication, push, merge, schedule changes or unrelated rule expansion. Preserve historical dirty foundations outside commits. Nuxt 4.5.2, Vitest 3.2.7, Playwright 1.63.0 and Colyseus/testing 0.18.5 are installed.

## Approaches and chosen policy

An ID-only exception would omit effects. Computing only from current holdings cannot detect a substituted source between serialized decisions. Freezing the aura for an entire encounter incorrectly retains a discarded Item for later tests and closure. Choose a private command-boundary source snapshot plus live applicability inside each validated transition. This is the author's design choice, independently reviewable; the user's automation permits self-approval.

Use one strict descriptor, `{ type: "other_world_aura_and_closure_clue", dice: 1, clues: 1 }`. Exactly one canonical definition and one effect are required, with exact keys and literal values; reject duplicate definitions, missing/extra effects and extra descriptor properties even for untyped engine callers. Existing Zod schema also rejects malformed network-independent content. Preserve canonical Item/Magical traits.

## Source binding and trusted transitions

Add a serializable `gateBoxBinding?: string` to private pendingLocationEncounter, not public state, protocol or activeTest. In a focused gate-box.ts module, define `gateBoxSnapshot(state, content): string` over a deterministic explicit tuple: schema version 1; pending actor/card/deck/Gate/location; canonical Gate Box definition including traits/effects; each seat's ID/location/defeated/eliminated status and Gate Box copy count; Gate Box count in Artifact deck/discard and each defeated holding. Include absence, not only an eligible holder. Preserve seat order and serialize explicit nulls for absent optional values. Do not bind unrelated Artifact order or RNG/deck contents. Snapshot equality is a consistency check on server-private state, not authentication against an attacker controlling the complete save.

At new Other World entry, validate current physical inventory and definition before effects/RNG, then capture the snapshot. At every external command continuing a pending Other World encounter, compare the saved snapshot before cloning/mutation/RNG, including decline and commands that will be rejected for other reasons. A mismatch returns an existing content error. Do not overwrite an invalid binding to make it pass. Entry resolvers have no prior snapshot to validate.

The validated transition may legitimately discard Gate Box through discard_item_possession, recycle it, defeat a holder or finish the encounter. Internal `otherWorldBindingIsValid` continues checking physical/current applicability but must not compare the old command-boundary snapshot after these trusted mutations. Only a successful outer resolver/executeCommand return reseals a surviving pending Other World state. A failed result never reseals input. Entry's direct exported resolver and the executeCommand route must share the same validation/sealing contract; nested routing must not reseal before validation. Every return path, including prevention and reroll decisions, is covered. This distinguishes trusted Item discard within a command from manual substitutions between commands.

When Gate Box exists in the content catalog, a restored pending Other World state missing the binding is rejected, even if the card is currently in the deck. Do not silently upgrade legacy saves: absence itself must be bound to stop insertion. Minimal test/custom catalogs without Gate Box may keep existing legacy behavior only if Gate Box is absent from every physical zone. This conservative migration boundary is a compatibility cost, not a new game rule.

## Dice and applicability

Before each new shared queue test, add one ordinary otherBonus exactly when pending.deck is other_world and a living, non-eliminated holder has the unique physical Gate Box on the actor's current space. Use artifactPhysicalIds/artifactSupplyIsValid, not a parallel inventory. The actor can be the holder. Include every initial and branch test, including a combatStage test if actually reached inside an Other World encounter: the printed scope says tests during that encounter. Never apply to Location, Research, standalone Combat, Action or Spell tests. Existing urban aura, improvements, highest Item channel, condition threshold and minimum pool rules remain unchanged.

An activeTest keeps its original dicePool/dice on owner-only reroll; never add dice retroactively. Future tests recompute live applicability after trusted discard. A remote, defeated or eliminated holder gives no bonus. Physical duplicates reject before effects/RNG rather than providing two dice. Colleague unsupported possessions remain guarded exactly as before except the new verified card.

supportsEncounterArtifacts admits a unique exact Gate Box as irrelevant outside Other Worlds; Other World entry/current revalidation admits its applicable aura. Classify it as irrelevant in standalone board/ambush combat and Spell Action validation only with exact definition and unique physical source. Do not open other Artifact IDs or silently ignore their applicable effects. A colleague's Gate Box outside Other Worlds adds nothing.

## Closure and physical Clue transaction

At recursive dynamic preflight, if any remaining branch can close_encountered_gate and the actor currently holds a valid Gate Box, validateArtifactClues must validate full physical supply and the actor's held bucket before prefix effects/RNG. Repeat this on restored commands. No Clue inventory requirement for a colleague-only aura or a branch without closure.

At the actual close_encountered_gate effect, recheck the source and bound original Gate. Move the physical Gate through existing close/recycle logic, set gateClosed and emit GATE_CLOSED; then reuse gainCluesFromPool for exactly one physical Clue if the actor still holds Gate Box. Keep both in the existing cloned transition and withOtherWorldRandomTransaction. Failure in reward token selection, Gate/Clue recycling or later queue effects rolls back the whole command's state/events and checkpointed RNG. Do not introduce numeric-only clues or a separate reward command. Existing queue consumption/gateClosed prevents double reward after JSON/reroll/reconnect. An exhausted valid Clue supply follows existing no-gain behavior; an inconsistent supply fails. Failure to close, colleague closure, discarded Gate Box or closure outside Other Worlds grants no reward.

## Acquisition and command boundaries

Only once both effects pass, supportedArtifact admits the strict descriptor in named gain and Puzzle Box draw/recycle; no on-gain action. Keep physical search/shuffle/unavailable semantics. validateTomeAction, validateArtifactTestAssets and Ruby command validation retain their independent source ID restrictions; passive ownership cannot authorize using Gate Box as an action source. No UI button is necessary. Existing generic dice/Clue events and owner-only choices suffice.

## Acceptance

Behavioral RED/GREEN must cover actor/colleague/remote/dead holders; initial and later tests; no bonus in each independent scope; unchanged reroll pool; source insertion/removal/location/definition/duplicate/missing-binding tampering before RNG including decline; legitimate Item discard then later test/closure; physical holder-only reward and no reward on failure/colleague closure; zero supply and discard recycling; invalid RNG rollback; JSON exactly-once; private projection; conserved named/Puzzle Box gain and rejected action source. Actual two-client Other World tests must cover owner-only reroll, colleague aura, holder Clue reward, reconnect and absence of private binding/deck data. Run sequential lint, typecheck, package-cwd test tasks, build, then default/Norman/Spell browser configs. Sole clean-context final reviewer; reproduce material runtime findings with failing tests. Commit only own changes or exact already-applied patches for dirty files and verify reverse --check.

## Design self-check

Both printed effects and all six supportedArtifact callers are covered. The snapshot policy covers absence and legitimate discard without freezing game effects. No generic RNG hardening or unused primitive is a separate deliverable. Runtime admission remains closed until the complete slice passes. No rule clarification is required from the user.
