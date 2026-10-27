# Silver Key Tome reroll design

## Intent and bounds
Complete the shared artifact_action Lore test consumer for T'tka Halot, Cultes des Goules, De Vermis Mysteriis and Necronomicon. Existing exact Silver Key quote/consume offers an explicit one-die zero-Clue payment once per round. Ordinary Clue/Norman/Asset options remain independent; Sanity costs and rewards are unchanged. No acquisition admission, Other World ability, other shared test consumers or packages.

## Approaches
A generic global reroll change would admit unbound consumers and is rejected. Four separate implementations duplicate the existing shared lifecycle. Chosen: one Tome-specific private checkpoint, covering original test and later artifact_payment/artifact_target decisions, composed with existing source validators and shared usage.

## Contract
Validate canonical Key source and physical Clues before initial RNG. Permit Key only in Tome test applicability, never supportedArtifact globally. Applicable multi-die Key/Trish reroll stays closed before RNG; use actual original active pool, and stop the guard after test completion. Persist full original test/decision/source presence and absence, usage, player/content, pools, physical inventories, action timing, targets and reroll ledgers. Validate before any resumed command and room restoration, including decline; seal successful transitions only, retire on completion. Minimal Key-absent catalogs retain legacy behavior; production missing checkpoints fail closed. Public state and colleague messages omit bindings/options/inventories. Deterministic failing reward operations retain input state.

## Acceptance and self-review
Engine tests cover all four zero-Clue tests and complete later refusal/reward, shared usage, ordinary alternatives, original-source/definition/options/test/usage tampering, absent Key substitution, later stage restoration, wrong owner, public omission, Trish one/multiple dice, rollback. Real room covers restore rejection, owner/reconnect/replay/isolation and private omission. Final repository and serial browser checks required. Self-reviewed and self-approved under explicit automation authorization. Existing Key scan visually rechecked; printed discount and independent Other World ability match settled contract. Dirty originals require exact own already-applied patches, never complete foundation commits.
