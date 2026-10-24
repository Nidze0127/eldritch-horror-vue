# Ruby of R'lyeh additional action

Implement the complete printed Ruby ability as the next prerequisite for Cthulhu8 Sea. The local `apps/web/public/cards/artifacts/ruby_of_rlyeh.webp` was visually read: once per round, during the Action Phase, spend 1 Sanity and perform 1 additional action. This is an ability, not an Action; no Lore test or normal action payment applies. Payment cannot spend the last Sanity. Existing turn timing requires use before the final ordinary action automatically hands off the turn.

## Approaches

Grotesque Statue needs both five physical on-gain Clues and a cross-subsystem optional Sanity prevention window. That is larger. A Ruby whitelist alone would silently ignore its printed ability. Choose a separate strict `USE_ARTIFACT_ABILITY` intent limited to Ruby, implementing payment/additional action atomically and exposing it in the existing Artifact tray. No new packages.

## Boundaries

Server owns cost, availability and reward. Keep pure engine types independent. Reuse `usedArtifactActionIds` as the physical card's round-usage registry (despite its historical name); normal round reset already clears it. Preserve performedActions and turn, so Ruby never permits repeating Travel/Rest or resetting investigator/component limits. Reject nonowner/inactive/ended/wrong-phase, pending resolution/trade/defeat, delayed/Detained, insufficient Sanity, missing or duplicate physical source, altered catalog effects and repeated use. Payment is a cost, not preventable loss.

Add exact typed canonical effect `action_phase_spend_sanity_extra_action` with fixed cost/reward 1. `supportedArtifact` may admit Ruby only with that complete executable descriptor. Its callers are named gain, Puzzle Box held/top applicability, Tome source validation and carried Artifact test applicability. Tome network intent remains restricted to the three Tomes. Generic encounters/combat continue to guard carried Artifacts; no broad possession applicability, Research reward activation, awakening, casting or readiness promotion. Cthulhu remains22/24.

## Verification and approval

Engine tests cover real descriptor, gain conservation, ability after JSON restore, once per round/new-round reset, no normal action cost, last-action use, repeat-action restrictions, atomic invalid sources/timing/payments. Protocol rejects client prices/identity/outcomes. Real two-client room tests cover authorization, synchronization, malformed/stale replay, restoration and isolation. Existing default/Norman/Spell browser regressions run sequentially along with lint/typecheck/test/build. UI uses existing authoritative availability and Sanity/usage projections.

Self-review: requirements map to implementation and tests; no unresolved rule choice. Self-approved under the user's explicit delegation. Base091b21e has clean tracked files; only unrelated `.superpowers/` is untracked, so new deltas can be committed normally. Old patches remain already applied.
