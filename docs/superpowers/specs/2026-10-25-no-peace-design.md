# No Peace for the Fallen

Status: self-reviewed and self-approved under the recurring user authorization, 2026-10-25. No interactive approval required.

## Intent and evidence

Implement the entire printed Event of mythos_green_12, viewed directly at apps/web/public/cards/mythos/mythos_green_12.webp: discard all possessions on defeated investigators' sheets, return all defeated investigator tokens/sheets to the box, then Lead gains Cursed. Icons retain their existing progression. This independent slice does not depend on Agency Quarantine.

## Approaches

Deleting defeated sheets alone would lose physical ownership and make old investigators selectable again. Retaining emptied sheets would leave their board tokens available. Selected approach: an atomic engine helper transfers Assets/Artifacts to discard, Clues to physical discard, Spells immediately to their private deck with a validated shuffle, records boxed investigator identities, and removes defeated sheets. Then reuse gainCondition for Cursed (including Blessed cancellation and existing-Cursed flip). No new packages or network command.

## Boundaries

Only completed green12 text with a living Lead may execute. Validate sheet identities, unique possessions and initialized/conserved affected supplies before mutation or randomness. Preserve living holdings, board Clues, existing discard/decks, and historical boxed IDs. Single-sided discards immediately recycle when their decks are empty (existing artifact-lifecycle-contract.md, Discarding p5), with validated server shuffle and without rewards or Reserve refill. Return travel tickets by deleting the sheet (tickets have no finite modeled supply). Defeat already returns Conditions and improvements; these are not on sheets. Boxed identities remain unavailable both for replacement selection and replacement exhaustion, across JSON and server round trips. Do not activate held cards or add on-discard abilities.

Failures leave input state unchanged. New stateVersion increments once through the enclosing command; completion clears the original card and opens replacement timing once. No prevention checkpoints or new private decisions are needed. Spells remain private and only public fronts appear in projection. Global existing unsupported Spell guards remain.

## Verification

RED/GREEN tests cover mixed sheets, empty sheets/no defeated investigators, Cursed/Blessed outcomes, failed final Condition operation rollback, duplicate/missing supplies, JSON, command ownership/cursor, replacement rejection and exhaustion, server sync/reconnect. Run sequential root lint/typecheck/test/build and default/Norman/Spell browser configs; one clean-context final reviewer.
