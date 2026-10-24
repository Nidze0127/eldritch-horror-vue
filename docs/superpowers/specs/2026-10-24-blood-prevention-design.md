# Blood Flows ordinary Health prevention

## Intent and verified source
Actual mythos_green_16.webp: Lead discards one chosen Monster, then loses Health equal to its toughness. Actual Bandages permits optional discard to prevent up to two Health for an investigator on the holder's space; Whiskey applies only to Sanity. Existing normal/non-Epic eligibility, full toughness at living investigator count, Monster pool return/shuffle and conservative awakening boundary remain.

## Approaches and decision
A board-combat split directly advances Statue but needs a separate staged Horror/Strength lifecycle. A complete Blood Flows integration reuses the live Mythos reaction and fixes an existing printed Item omission. Choose the latter bounded slice now; it does not advance Statue admission. No generic unused loss primitive.

## Design
After successful Monster selection/physical return, save private bloodFlowsLoss using MythosLossCheckpoint plus original Monster ID/instance ID, original toughness and living count. Keep current card/Lead until resolution. Offer unique living same-space Bandages to its owner through existing mythos_damage_prevention; full/up-to-two, one point or decline. Revalidate exact source on every decision, including decline. Validate card/icon/Lead/living recipient, original numeric toughness, remaining loss bounds and absence of discarded instance. Clone checkpoint in executeCommand's manual private copy.

After reactions, apply Health once, clear private checkpoint before defeat or card completion. JSON restore cannot repeat Monster selection/return/shuffle or damage. Existing defeat handler finishes the card; no next-seat queue is introduced. Sanity and physical Clues unchanged. No eligible Monster completes without reaction. Retain pre-discard non-Azathoth awakening guard. No new command, package, supported Artifact or broad combat/possession coverage.

## Verification and approval
RED/GREEN full/partial/decline, lethal rescue/defeat completion, zero/one loss, ownership/privacy, JSON and exact source/card/recipient/amount/Monster binding. Real two-peer reconnect and stale rejection. Independent clean reviewer; sequential lint/typecheck/test/build and default/Norman/Spell browser configs. Existing dirty foundations remain outside commit; only exact already-applied own patches, reverse --check.
Self-review: loss begins only after irreversible-in-game Monster return, but command transitions remain atomic; pending state retains that completed step. All required behavior has a test target. Self-approved under explicit automation authorization.
