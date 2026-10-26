# Conserved shared-test Clue payment

Self-reviewed and self-approved under the automation's standing authorization. Baseline fa6abb1; predecessor chat completed and memory finalized at 23:34:23Z. This is a runtime prerequisite for Silver Key's shared payment caller, not card admission or a repeated ordinary-payment extraction.

## Problem and approach

The shared `test_reroll` continuation still uses `discardHeldClues`: it checks only held length and bypasses physical payment entirely when the reserve pool is absent. Thus a production pending test can spend a substituted/duplicated token or accept missing canonical supply before rolling. Norman action and Nightmares already use conserved quote/consume. Reuse that live helper for ordinary paid rerolls; do not create another abstraction or alter RNG wrappers.

Alternatives: extend the generic discard helper, which would change losses/discards outside payments; or implement all Silver Key semantics now, which combines five callers, consent and new source bindings. Chosen bounded prerequisite fixes an existing executable caller before extending its modes. No unused helper, new package, card whitelist or framework API.

## Contract

For selected `die-N`, require one Clue and quote/consume nominal one ordinary payment against complete physical catalog before RNG. Preserve public CLUE_SPENT_FOR_REROLL and recalculated test successes, ownership, active continuation and action timing. Invalid physical supply returns CLUE_CONTENT_MISSING without touching input or consuming RNG. A genuine legacy custom catalog with no Clue definition and no physical Clue zones keeps its count-only behavior. A catalog or any physical zone marks a physical state; absence of its counterpart fails closed. Do not expand Norman reroll contexts or change free Asset rerolls/decline.

Acceptance: production valid payment conserves exact IDs; restored missing reserve/held/canonical token, duplicate/foreign physical ID, public/held mismatch and duplicate canonical definitions reject before RNG; catalog-only or zones-only fails closed; no-content/no-zones legacy still pays once; wrong owner/replay rejects; normal/Blessed/Cursed derived results remain correct. Existing actual multiplayer and browser regression suites must pass.

Artifacts11/14, Mythos28/51, Cthulhu24/24 and readiness remain unchanged. Full Silver Key contract ed20007 remains pending. No acquisition, source usage/discount, free Other World reroll or UI is implied by this change. Checks certify combined dirty workspace; own index delta must be stored as an already-applied patch, never the historical foundation.
