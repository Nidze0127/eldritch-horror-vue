# Necronomicon action design

Self-reviewed and self-approved 2026-10-26 under the automation's explicit authorization.

## Intent and evidence
Implement the complete printed Necronomicon action as a live dependency toward generic Artifact rewards. Author viewed apps/web/public/cards/artifacts/necronomicon.webp: Action, test Lore; if passed, may spend 1 Sanity to gain 2 Spells. Heart of Corruption remains closed; this does not admit the other eight unsupported Artifacts or promote readiness.

## Approaches and decision
Reuse the Tome test, optional owner payment and component action accounting, with two sequential existing gainSpell random requests. A dedicated test finalizer would duplicate the existing success-to-payment flow: no Spell gain occurs in finishSkillTest, so its event-only return need not change. Both fallible gains occur in the CommandResult payment branch and failures propagate before changing the caller's state. A generic reward engine would broaden this task without a live requirement.

## Contract
Only exact canonical Necronomicon metadata (one descriptor, amount 2, unique catalog identity) is admitted. Protocol accepts only its ID and no outcome/cost fields. Validate original unique physical source, active owner, phase, available action, once-round use, held applicability, restored test and payment as for other Tomes. Lore rerolls use existing owner choices. Failure, decline or unspendable last Sanity completes one action with no gain. Success offers optional owner-only payment. Payment spends exactly one Sanity as a cost, never Statue prevention, retains the Tome, gains twice from the evolving physical inventory and completes one action/version increment.

Preserve duplicate-kind retry/shuffle, bottom draw, no available unowned kind and finite supply semantics from spells.ts. Validate complete physical inventory at accepted payment, including restored queues; invalid second shuffle returns failure without partial first reward, cost, action or decision consumption. Public state exposes fronts only. No new packages, intents, casting or other held-Spell guards.

## Verification
RED/GREEN engine tests cover restored payment/test, failure/decline/last Sanity, ordinary rerolls, exact descriptor, owner/stale/invalid source, duplicate bottom draw, one/no unowned kind, empty supply, corrupt inventory and second-gain RNG failure. Protocol schema, production-room two-peer owner/public filtering/reconnect, and dedicated browser action/reload flow. Sequential lint, typecheck, test, build and default/Norman/Spell plus dedicated Playwright. Preserve dirty foundations; commit only own exact already-applied patches for dirty originals and verify reverse checks. One final fresh-context reviewer.
