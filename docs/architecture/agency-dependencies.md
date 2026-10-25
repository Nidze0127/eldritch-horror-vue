# Agency Quarantine: Monster damage prerequisites

Audit25 October2026, baseline43d5499 plus historical already-applied dirty prerequisites. Agency and encounter-origin Services remain unsupported; General12 remains closed. This iteration changes documentation only. It does not implement or enable the card.

## Verified ability and live reproduction

Author viewed apps/web/public/cards/assets/agency_quarantine.webp, SHA256fde035aae5dae476cdb3e4c910195e9e287262919345f4ebeb51aed272e03393: value4 Service; when gained choose a space, each Monster on that space loses4 Health, then discard. There is no non-Epic restriction or combat requirement. Canonical assets.generated.ts agrees; assets.ts has no executable descriptor for Agency.

Disposable .superpowers/agency-dependencies/probe.ts drives ACQUIRE_ASSETS and RESOLVE_DECISION with six successful Influence dice, conserved canonical Asset supply, and a Wraith instance at Rome. Direct purchase succeeds, holds Agency, leaves Monster damage0 and consumes one action. Mixed Agency/Sanctuary succeeds, holds Agency, leaves damage0 and pauses for sanctuary_condition with the action still uncharged. No space choice or Agency discard occurs in either case. These observations reproduce a known unsupported path, not passing tests for a new implementation. They add concrete Monster/purchase evidence to the earlier Service inventory.

index.ts acquire_assets_purchase selects the shared paid queue only for Sanctuary/Delivery/Wireless/Charter. Its direct fallback holds an unrecognized Asset. sanctuary-gain.ts advanceSanctuaryPurchase has the same fallback inside mixed queues. Adding only an Agency ID to this queue would still execute neither damage nor discard.

## Existing damage handlers are not general defeat handlers

The two MONSTER_DEFEATED emitters in engine index.ts are continueBoardCombat and the artifact_target decision branch for T'tka Halot. Both add damage, compare against toughness, remove the instance, update monsterLocationIds, and append a non-set-aside normal Monster ID to the cup. Neither is a reusable serializable generic defeat continuation.

resolveCombatEncounter rejects specialEffect and Ancient One statistic placeholders before RNG, so its current scalar path is deliberately protected from Wraith's text. T'tka's artifactTargets explicitly excludes specialEffect Monsters and Ancient One toughness; restored artifact_target decisions revalidate through the same filter. Therefore canonical Wraith cannot currently be targeted by T'tka either. Copying only its damage loop would remove that protection. Agency cannot treat all Monster specialEffect strings as combat-only: canonical monsters.ts gives Wraith a when-defeated optional Cursed discard, whereas Mi-go/Byakhee/Skeleton rewards explicitly require a Combat Encounter. Agency's effect is not combat and must not execute those combat-only rewards. Spawning/Reckoning text also does not fire merely because Agency damaged or defeated a Monster.

Important evidence boundary: the viewed monster_wraith.webp and epic_monster_shub_niggurath.webp are front artwork, not readable rule reverses. Their inspection does NOT visually verify specialEffect text. The distinctions above are grounded in current canonical transcription. Before implementing new handlers, locate and inspect the actual corresponding rule backs/source or authoritative rules; do not promote those transcriptions to scan-verified execution based on the artwork alone.

## Further required boundaries

| Boundary | Current evidence | Requirement before complete Agency admission |
| --- | --- | --- |
| Current toughness | scalar callers use base plus perInvestigator times players filtered by !defeated && !eliminated | Keep that living-player predicate and existing partial damage; validate catalog/instances and integer damage before purchase and restored choice |
| Cultists | monster_cultist has ancient_one placeholder; namedAmbushStats supports exact normal Cthulhu profile only | Resolve applicable authoritative profile without firing pre-Strength combat text; don't widen named ambush support implicitly |
| Epic immunity | canonical Shub-Niggurath specialEffect prohibits Health loss before3 solved Mysteries | Damage prevention must be evaluated before damage; don't interpret unsupported awakening as supported merely because an Epic token exists |
| Conditional toughness | Dunwich Horror canonical specialEffect depends on a Prelude | Honor supported game setup and refuse unverifiable setups; don't silently use the default scalar for an active override |
| Physical destinations | both scalar defeat loops omit a set-aside return; Blood Flows and World Fights Back discard handlers explicitly use set_aside:<monsterId> and shuffle the normal cup | Verify defeat-versus-discard rules and exact set-aside/Epic disposition before sharing code; do not call a discard handler that skips defeat triggers |
| Defeat triggers | Wraith canonical text is general, unlike combat-only rewards | Owner-private optional Cursed discard with physical Condition lifecycle and JSON continuation; exact chooser/eligible scope requires actual rule evidence |
| Mystery progress | mysteries.ts has defeat_epic_monster and collect_defeated_non_epic_monster data; base-game-mysteries.md says card-specific runtime triggers remain unwired | Don't equate emitting MONSTER_DEFEATED with recording the matching Mystery trigger; preserve future before-return collection hooks |
| Multiple targets | Agency says each Monster on one chosen space | Bind one space and every physical instance; no per-Monster retargeting, partial replay, duplicate cup return or skipped later damage after a reaction |
| Paid lifecycle | existing Services retain pending physical cards until completion | Retain paid order, source, action budget, private owner choices, JSON/reconnect, once-only discard, immediate depleted-deck recycling, refill and atomic rollback |

The set-aside observation is a source difference, not a claim that a new conservation regression has been reproduced in existing combat. No historical runtime behavior was changed here.

## Next implementation

First close the currently executable inert purchase: reject selection of unsupported Agency before Bank Loan draw, payment, Reserve mutation, or entering a mixed Service queue, while leaving supported purchases usable. This is a complete, narrow live bugfix with public-command RED/GREEN and real-room restored purchase/reconnect coverage; it must not be described as Agency support. Test direct/mixed order, loan selection, JSON restoration, exact no mutation/no RNG, retry with supported selections and guest ownership. Keep Agency visible as content but do not charge an action for an unexecuted printed ability. Do not add an empty runtime descriptor or pretend that a held Agency is harmless.

After that guard, a genuine gameplay dependency is a live generic-defeat reaction for Wraith after inspecting its actual rule text. Both existing damage callers exclude canonical Wraith, so integrate its reaction in the eventual Agency vertical slice rather than adding an unused helper. A separate deliberate caller expansion would need its own complete design. The Agency slice must bind the physical Monster/source, physical Cursed supply and eligible owner, retain the parent action through JSON/reconnect, and return the token exactly once. Full Agency design must address the rest of the table; this audit does not pre-approve it. No broad awakening/Mystery implementation follows automatically.

Historical dirty index.ts and GameRoom.test.ts remain outside the documentation commit. Verification of this workspace does not prove a clean checkout missing their prerequisite patches. No historical patches are reapplied.

## Purchase guard follow-up

The subsequent live correction now rejects selected Agency before any Loan RNG, payment, Reserve change or paid queue entry; see agency-purchase-guard.md. Earlier inert-purchase observations describe the audited baseline. This is rejection of an unsupported ability, not Agency support. Supported retries and optional Reserve discard remain usable. The complete damage/reaction slice above remains necessary.

## Physical defeat return follow-up

The later set-aside-defeat.md correction now conserves supported normal set-aside tokens in both existing defeat callers, including restored board-combat prevention and simultaneous investigator defeat. The missing-return observations above describe the audited baseline. No Agency or additional Monster text is admitted; the remaining reaction/immunity/Mystery dependencies still apply.
