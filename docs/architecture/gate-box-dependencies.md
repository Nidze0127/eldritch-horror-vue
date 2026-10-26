# Gate Box dependencies (2026-10-26)

Documentation-only audit after Lightning Gun 59b552b. Gate Box remains unsupported; Artifacts 9/14, Mythos 28/51, Cthulhu 24/24 and readiness unchanged.

## Printed source and recipients

Author visually inspected apps/web/public/cards/artifacts/gate_box.webp, SHA256 68867C4222D7CD43C26FCFC7B563AE1BB684A0F3FE217FC9477CAFDD1B20F544. The Item — Magical front gives investigators on the holder's space one additional die for tests during Other World Encounters. Its second ability gives the holder one Clue if that holder closes a Gate during an Other World Encounter. A colleague benefits from the die aura but closing a Gate does not award the colleague's Gate Box holder a Clue. No action, payment, once-round limit or on-gain reward is printed.

packages/content/src/artifacts.ts transcribes both sentences but assigns no Gate Box engineEffects. effectText is not executed. Future strict typed descriptor(s) must represent both abilities and reject malformed/extra effects; do not infer support from an empty array.

## Current boundaries and reusable paths

| Boundary | Current behavior | Complete future prerequisite |
| --- | --- | --- |
| Other World entry/resume | index.ts otherWorldPossessionsAreSupported rejects every same-space living holder's Artifact except a unique verified Pallid Mask. otherWorldBindingIsValid repeats it on restored commands. | Validate exact physical Gate Box sources for actor and colleague without opening other Artifact/Asset/Spell effects. Keep Akachi/Yog-Sothoth restrictions. |
| Shared encounter applicability | validateEncounterDynamicInstructions calls supportsEncounterArtifacts from encounter-assets.ts for the actor, separately from Other World entry. Gate Box is rejected there too. | Scope-aware admission must agree at entry and every recursive continuation. Adding only the Other World exception still cannot execute a holder's encounter. |
| Dice | continueLocationEncounter calculates every node test via calculateDicePool. Its existing nonCombatEncounterAuraBonus implements Urban Guide city aura; Gate Box is absent. | Add the verified aura only when pending.deck is other_world, for every eligible test in the initial and branch queue. Preserve improvement, conditions, Item highest-channel rules, min pool and existing reroll semantics. Never reuse the city aura as Other World support. |
| Closure | applyLocationEncounterEffects close_encountered_gate validates bound original Gate, moves its physical ID to discard/recycle, sets gateClosed, emits GATE_CLOSED. No Artifact reward. | Only actual actor-held Gate Box closure earns one physical Clue. Couple reward and flag atomically; duplicate closure, JSON resume and failed reward/shuffle must not double-close or double-gain. No reward for failure, another investigator's closure, or closure outside this encounter. |
| Physical Clues | gainCluesFromPool already transfers/recycles physical supply; validateArtifactClues delegates to existing inventory checks. | Reuse physical transfer and exhausted-supply semantics, with preflight before irreversible prefix effects/RNG. Do not increment numeric clues alone. Test malformed and exhausted supply separately. |
| Acquisition | validateNamedArtifactGain and Puzzle Box held/next-draw checks depend on supportedArtifact; finishRestTest and gainNamedArtifact are existing conserved gain paths. | Admit only after both abilities work; no new on-gain effect. Reuse named-search shuffle/unavailable supply and deck/discard/recycle behavior. |
| Other supportedArtifact callers | validateTomeAction, validateArtifactTestAssets and Ruby USE_ARTIFACT_ABILITY are the remaining three of six call sites. Tome and Ruby source IDs are separately restricted. | Classify Gate Box as irrelevant for Action tests while checking exact definition/uniqueness. Keep source command restrictions; this passive needs no new intent. |

supportsEncounterArtifacts also protects Location/Research/nested ambushes, not only Other Worlds. Other World acquisition admission must not accidentally give Gate Box a general test bonus or erase unsupported companion effects. Spell casting and board/ambush combat applicability are independent callers to inspect before global card admission; unused applicable dice modifiers cannot be silently ignored. Aura sources must be physically unique across players, deck, discard and defeated holdings, using existing artifactPhysicalIds/artifactSupplyIsValid rather than a second inventory model.

## Next complete runtime slice

Design the complete two-ability passive, then implement RED/GREEN with a strict canonical descriptor, private source binding/revalidation policy and no new protocol action. Resolve legitimate source disappearance through Item discard/defeat versus substituted source during JSON restoration explicitly; avoid either retroactively applying a die to an already rolled test or permitting a newly inserted counterfeit. The Other World physical card/Gate binding and random transaction already exist and must remain intact.

Required behavioral cases: holder and same-space colleague tests; remote/defeated/eliminated holders excluded; initial and branch tests; ordinary Location/Research/Action/Spell/combat tests unaffected; owner-only reroll with unchanged rolled pool; source/catalog substitution and duplicate physical copies reject before effects/RNG, including restored decisions; holder closure gains one physical Clue exactly once; colleague closure no holder reward; failure no reward; exhausted supply, discard recycling, invalid shuffle rollback and defeat cleanup; named/Puzzle Box acquisition conservation. Actual two-client Other World flow must show private owner choices, public dice/Clue outcomes and reconnect/JSON continuation without revealing private deck/source bindings. Existing default/Norman/Spell browser checks remain serial.

This audit is complete only after independent review and recorded regression evidence in docs/superpowers/plans/2026-10-26-gate-box-dependencies.md. It does not implement or approve any runtime effect.
