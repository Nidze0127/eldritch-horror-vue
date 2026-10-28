# Silver Key shared encounter lifecycle

> Status after c5d9a2f (2026-10-28): the recommended ordinary Location/Research consumer below has been delivered. This document preserves the earlier source audit; its present-tense implementation gaps describe 95ce422, not current runtime behavior. Current support, retained exclusions and verification are recorded in [ordinary encounter status](silver-key-ordinary-encounter.md) and [completed execution journal](../superpowers/plans/2026-10-28-silver-key-ordinary-execution.md). Do not restart the superseded 2026-10-27 ordinary encounter plan. Other World and acquisition remain closed and require separate source verification before design.


Source audit at95ce422, after Condition action payments. Documentation only: Silver Key acquisition stays closed, Artifacts11/14, Mythos28/51, Cthulhu24/24 and readiness unchanged. This supplements the payment contract and dependencies note; it does not replace either.

## Interpreter and source map

All paths below are in packages/engine/src/index.ts unless named otherwise.

| Stage | Existing behavior | Consequence for next runtime slice |
| --- | --- | --- |
| Entry | resolveLocationEncounterImpl and resolveResearchEncounterImpl parse/bind the actual top card and call supportsEncounterAssets. resolveOtherWorldEncounterImpl has an independent otherWorldPossessionsAreSupported gate. | A global supportedArtifact whitelist cannot establish encounter support. Keep Other World admission closed until its separate printed reroll works. |
| Dynamic preflight | validateEncounterDynamicInstructions checks supportsEncounterArtifacts for the pending actor/remaining nodes; recursion validates descendants. continueLocationEncounter repeats dynamic preflight before removal/progression. | Initial and restored scope must agree. A new ordinary encounter allowance must not accidentally admit Other World or nested Combat through a shared helper. |
| Physical removal | continueLocationEncounter calls removeOtherWorldEncounterCard, removeResearchEncounterCard and removeLocationEncounterCard before interpreting the queue. Each owning module maintains its current draw/discard rules. | Key code must compose with these validators, not repeat physical removal or replace provenance. |
| Initial test | continueLocationEncounter computes original pool with Gate Box, held-Clue bonus, city aura, skill bonus and combat Item bonus, rolls dice, then creates ActiveTest only with positive Clues or an eligible Asset reroll/increment. | Adding a Key option to createTestRerollDecision alone loses zero-Clue Key-only decisions. Both initial availability and regenerated options need the same capability. Trish must use the original pool, not a reroll subset. |
| Repeated choices | createTestRerollDecision regenerates options; RESOLVE_DECISION consumes an explicit payment/source then recomputes successes. Key currently has an explicit list of other supported continuations, excluding location_encounter. | Add only a validated source scope to that allowlist. Preserve actual physical payment and the existing round ledger; no implicit free reroll. |
| Test exit | location_encounter finalization copies final dice/successes to pending, advances ambush stage if any, replaces the current test node with pass/fail and resumes the interpreter. | A subsequent authored test gets its own original pool/checkpoint; the round discount stays spent. Do not replay the prefix, card removal or reward. |
| Item discard | location_encounter_choice distinguishes discard_item_assets from discard_item_possession. The latter can remove an owned Artifact, append artifactDiscardIds and recycle the physical discard before continuing. This branch emits no dedicated Artifact-discard event; the Asset branch emits ASSET_DISCARDED. | A trusted Key discard must retire its future options without resetting spent round usage. Validate before the transition and reseal only after success; do not repair a forged restore. |
| Existing bindings | Gate Box and Glass own their applicable bindings; validAmbushResume/sealAmbushResult bind ambush stages/source. Location/Research draw, authored/marker and continuation modules own their independent invariants. | These are not a generic Key payment/usage seal. New validation must compose with them and cover decline as well as payment. |

## Additional modeled cost path

The parser in encounter-instructions.ts accepts optional costs consisting of nonpositive clues/health/sanity effects (plus its modeled Condition/delay and Item cases). canPayEncounterCost totals negative Clue amounts against the public count. Selecting accept in location_encounter_choice inserts an effects node marked paidCost:true and the reward. applyLocationEncounterEffects handles negative Clues through discardHeldClues and CLUES_DISCARDED.

That is a different executable mechanism from a Clue reroll. Applying Key by changing all negative Clue effects would also discount involuntary loss and is invalid. Before Key admission, either integrate explicit discounted optional payment with quoted nominal/actual cost and genuine spend semantics, or retain a recursive guard for optional positive Clue costs. Audit evidence establishes parser/interpreter support, not the existence of a particular verified canonical printed card using it. No new card transcription or rule interpretation is asserted.

## Condition Reckoning is a separate live prerequisite

resolveConditionReckoning can create Strength/Will condition_reckoning tests for six Injury/Madness kinds. However, resolveMythosReckoning's live yellow-icon preflight currently admits only Blessed/Cursed and nontriggering Detained, rejecting the six tested kinds before execution. Blessed/Cursed use fixed non-test rolls. Therefore merely adding Key to the helper would not complete live Condition Reckoning support; merely guarding it would not fix a newly demonstrated live gameplay defect. Keep that future lifecycle separate and test real yellow-icon progression when opening it.

## Recommended next complete consumer

Implement the round discount in ordinary non-Other-World Location/Research test rerolls using the shared interpreter and existing quote/consume. Retain recursive Key guards for nested ambushes and optional positive Clue costs until their complete payment lifecycles are supported. If trusted Item-possession removal is not included in that slice, guard it recursively too; do not silently disable the printed Item trait. This is a proposed bounded scope, not delivered support.

The next runtime design must choose those retained guards explicitly and test them before prefix effects/RNG. Acceptance must include: zero-Clue initial checkpoint, paid-versus-discount-versus-decline, original-pool Trish, thresholds, consecutive authored tests with one shared round use, owner-only reconnect, source present/absent and changed definition/usage/dice/queue after JSON, missing whole test/seal, rollback, physical marker/card conservation and exact finalization. Verify Key disappearance through authorized Item discard if admitted; otherwise prove that branch rejects before effects. Other World free per-test reroll, co-possession/transport and acquisition remain independent obligations.

Spec and execution ledger: docs/superpowers/specs/2026-10-27-silver-key-encounter-lifecycle-design.md and docs/superpowers/plans/2026-10-27-silver-key-encounter-lifecycle.md. All historical patches are already applied; never apply them twice.
