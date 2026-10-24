# Standard board combat Item prevention

FIGHT_MONSTER now resolves standard Horror before rolling Strength. Each ordinary loss can suspend in private `boardCombat` with owner-only `combat_damage_prevention` using existing RESOLVE_DECISION. The printed Bandages/Whiskey fronts were visually checked: discard to prevent up to two Health/Sanity loss for an investigator on the holder's space. One-point and decline options remain available. Prevention reduces full raw damage before actual resource loss is capped.

The combatant may carry only exact implemented Whiskey/Bandages discard descriptors; other carried Assets retain the prior rejection. Eligible living same-space colleagues can react. Existing special Monster, Spell, awakening and Artifact support boundaries remain unchanged; this is not possession-aware combat or board combat rerolls.

Horror defeat stops before Strength RNG. Health reaction retains calculated Strength dice and Monster damage until the remaining Health loss and Monster damage resolve simultaneously. Exact physical normal Monster returns once; set-aside and epic Monsters do not enter the normal cup. Encounter progression and encountered IDs change only on completion, retaining the existing defeated-investigator continuation. The exported direct helper retains its non-advancing semantics.

JSON, manual server clone and reconnect retain private checkpoint/decision identity. Restored decisions revalidate original actor/location/turn/skills/conditions/resources/living count, Monster instance and catalog, and the exact unique physical Item even on decline. Neither checkpoint nor option IDs is synchronized publicly. Client commands remain intents.

Scope: Cthulhu23/24, Grotesque Statue unsupported. Remaining prerequisites include encounter Artifact applicability and both physical deck-acquisition on-gain hooks, followed by complete Statue reaction/payment/round usage. Current tests cover the combined dirty workspace. Already-applied prior foundations remain outside the scoped commit; own zero-context patches require `git apply --reverse --check --unidiff-zero` for verification and must never be applied twice.
