# Set-aside Monster defeat conservation

Baseline d765c9d plus historical already-applied dirty prerequisites. Self-reviewed and self-approved under the automation's explicit authorization.

## Intent and evidence
Agency's dependency audit identifies missing physical return in both existing defeat callers. Resolve that live correctness defect before adding Agency. Reference Guide printed page10, Set Aside, says a discarded component set aside during setup is set aside again; page8 Monster groups defeated and discarded tokens under its return rule. Official source: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf. Existing Blood Flows/World Fights Back already use private `set_aside:<monsterId>` pools. Board combat and T'tka currently remove set-aside instances without putting them in any supply. Existing tests only assert exclusion from the normal cup, missing conservation.

## Approaches
1. Complete Agency now: requires unresolved component-specific reaction/awakening/Mystery boundaries and would combine independent rules work.
2. Correct both live defeat return sites (chosen): small used prerequisite with public command tests and multiplayer restoration.
3. Add an unused general defeat API: rejected because there is no complete new caller.

## Contract
On defeat of a supported normal set-aside instance, append exactly its Monster ID once to `set_aside:<monsterId>`, preserving existing tokens and normal cup order. Do not shuffle set-aside supply or consume RNG. Ordinary normal and Epic behavior stays as it is. Surviving targets return nothing. Preserve current living-player toughness predicate, simultaneous damage, private reaction ownership, JSON continuation, events, action completion and stale replay rejection. A paused combat has no physical return until its final Health reaction resolves, including simultaneous investigator defeat.

No new network input, packages, Monster special-effect support, broad pool validation, normal cup shuffle change, Agency admission, awakening or Mystery coverage. Both calls already work on cloned command state. Hidden pool arrays remain private.

## Delivery
Two localized return-site fixes, new engine conservation tests and live two-peer restored combat test. Save own applied deltas to the dirty engine/server registration files as exact patches only; never commit their historical foundation. Full sequential checks and default/Norman/Spell browsers, one final fresh-context reviewer. Checks validate combined workspace, not a clean checkout missing historical patches.
