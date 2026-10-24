# Grotesque Statue: current live continuation boundary

Historical boundary below; the completed Statue ability and current applicability are documented in [statue-ability.md](statue-ability.md). Cthulhu3 Sea still remains separate.

This is the current source inventory after board Artifact applicability commit a9c29a6. The earlier statue-dependencies.md is a historical audit: its monolithic board combat and missing Mythos Item checkpoint descriptions are superseded by board-prevention.md and the completed Mythos prevention documents. Cthulhu remains23/24; Statue is unsupported.

The actual apps/web/public/cards/artifacts/grotesque_statue.webp says: gaining this card **from the deck** gains five Clues; once per round its holder may spend one Clue to prevent all Sanity loss from one effect. The author viewed this scan in this run. It does not give a colleague a prevention aura. Same-space Whiskey/Bandages ownership remains a separate reaction source; a colleague merely holding an Artifact is not grounds for a new blanket rejection guard.

## Current ordinary-loss seams

All functions below are in packages/engine/src/index.ts unless stated otherwise.

| Reachable path | Existing suspension and future Statue integration |
| --- | --- |
| continueFromBadToWorse | privateState.fromBadToWorseLoss retains simultaneous losses and post-loss Clue discard; add holder reaction before damage and before discarding Deal Clues |
| continueTideOfDespair | privateState.tideOfDespairLoss retains chosen simultaneous two-Health/two-Sanity loss; add holder reaction after choosing loss and before damage/next seat |
| continueBoardCombat, Horror stage | privateState.boardCombat stores uncapped Horror result and loss before Strength RNG; add self reaction to this existing stage, not after Strength or combined damage |
| continueLocationEncounter, ordinary effects | Adjacent Health/Sanity effects are grouped and placed into damage_reaction only when encounterDamagePreventions finds an Asset source; Statue must also trigger this insertion without an Asset present |
| applyLocationEncounterEffects, ambush_horror | Direct ordinary Sanity loss precedes Strength, but held Artifact ambush applicability is closed; retain that boundary unless the full ambush continuation is explicitly integrated |

The other direct damage calls are Health-only: board Strength, Unexpected Betrayal, Heat Wave (sanityLoss is validated zero), Torn Asunder, Blood Flows and the encounter ambush Health result. They need no Statue decision. The low-level exported damageInvestigator remains synchronous; merely teaching it to return a choice would break callers that continue immediately. Future integrations must use their existing caller checkpoints.

packages/engine/src/mythos-prevention.ts currently models only discardable Asset sources. mythosPreventionSources, offerMythosPrevention and boundMythosPrevention share Mythos and standard combat use. A Statue source needs a distinct discriminant: retain its Artifact, pay one physical held Clue, prevent the entire remaining Sanity component, and record round usage only on acceptance. Do not squeeze it into assetId/discard semantics or consume an additional action. Both decision handlers (mythos_damage_prevention and combat_damage_prevention) and encounter damage_reaction need exact restored binding even on decline.

## Acquisition and payment

The two real deck gains are gainNamedArtifact and finishSkillTest/rest_asset Puzzle Box success. Both must execute the same five-Clue on-gain behavior only after an actual physical deck acquisition. Named search when unavailable still shuffles but gives neither Artifact nor Clues. Puzzle Box top draw is not a named search. A failure must roll back the containing command, including Box discard/draw, search shuffle or partial Clue draw; do not throw after mutating canonical state.

gainCluesFromPool already handles physical supply/discard recycling and partial exhausted supply. Reuse its semantics instead of manufacturing five numeric Clues. discardHeldClues permits legacy fixtures with no physical pool; Statue's printed payment must first require exact held-count/pool consistency rather than silently using that compatibility branch. Admission requires exact canonical descriptors and physical Artifact uniqueness; supportedArtifact and supportsEncounterArtifacts are separate boundaries.

Ruby/Tome/Norman Sanity payments and optional printed costs are payments, not preventable ordinary loss. Keep their routes separate. A dedicated Statue round-use record must survive clone/JSON/reconnect and reset at the real round boundary; usedArtifactActionIds is an action-use record and must not accidentally make prevention an action. Existing action reset/setup sites are useful locations to inspect, not proof a new record already resets.

## Next complete implementation and acceptance evidence

Implement Statue as a complete supported Artifact before admitting its Research reward: exact descriptors, both real on-gain sites, self-only physical-Clue/once-round reaction in the reachable supported ordinary-loss callers, and explicit applicability boundaries for ambush/Item selection. Do not add another standalone broad guard or an uncalled prevention calculator. Keep unsupported ambush/Artifact Item discard paths closed until their full semantics are implemented.

Future RED tests must prove: no-Asset self reaction; colleague Whiskey/Bandages ordering and independent ownership; full uncapped Sanity prevention before lethal defeat/Strength RNG while simultaneous Health remains; accept/decline/foreign owner; spent/depleted/duplicate physical Clues and malformed/duplicate Artifact; two effects in one round and real reset; JSON/restored decline without repeated payment/draw/loss/advance; both acquisition paths with found/unavailable/exhausted supply and rollback; costs never prompt; Health-only events never prompt; actual two-peer reconnect/private state. Only then design the Cthulhu3 Sea reward from its scan. This is a future acceptance boundary, not a claim that this run implemented it.

Verification here covers the combined dirty workspace. No earlier already-applied patch is reapplied or committed as a source foundation.
