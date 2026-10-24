# Item possession instructions with Asset-only holdings

Self-reviewed and self-approved under the automation's explicit delegation.

## Intent and evidence
Actual General12 Sea scan says Strength, failure discard one Item possession. General08 City says recover two Sanity, Observation, failure discard one Item possession. Both scans viewed before design. Canonical content already records `discard target:item`; engine rejects it.

## Approaches
Full Artifact discard requires a faceup public pile, empty-deck recycling, named searches of discard and every gain's conservation changes (FFG Reference Guide p5 Discarding). It is a separate larger lifecycle slice; immediately shuffling a discarded single-sided Artifact would be wrong. Chosen minimal live slice executes the printed instruction only when the actor carries no Artifacts. It reuses conserved Item Asset selection and discard; it must never interpret Item possession as Item Asset for an actor carrying an Artifact. Ignoring Artifacts or admitting specific IDs is rejected.

## Contract
Parse `discard target:item` as a distinct internal `discard_item_possession` node, single mandatory discard only; no optional costs or amount expansion. Before any prefix recovery/dice/draw, reject sections containing it when the actor holds any Artifact. Recursively apply the same guard to restored queues. With no Artifact, select exactly one owned conserved Asset with Item trait; exclude Allies, reject foreign/duplicate/injected IDs and non-owner commands. No Item means discard nothing. Existing JSON/reconnect/physical encounter lifecycle and die rerolls apply. Ordinary `discard_item_assets` remains unchanged and continues admitting supported Artifacts.

## Non-goals
Artifact lifecycle, Other World expansion, broad possession acceptance, new commands/packages, readiness promotion. Canonical sections with unsupported sibling effects remain rejected whole. General08 City and General12 Sea gain the supported domain above; General03 City remains blocked by unsupported Asset reward.

## Validation
Observed RED then GREEN for canonical both branches, prefix order/cap, no Item, Item versus Ally, private reroll-to-choice, ownership/JSON, restored Artifact injection, duplicate conservation and zero RNG on initial rejection. Real two-peer room with reconnect. One clean-context final reviewer; sequential lint/typecheck/test/build and all three Playwright configs. Dirty integration deltas saved as exact already-applied patches, not whole baseline files.
