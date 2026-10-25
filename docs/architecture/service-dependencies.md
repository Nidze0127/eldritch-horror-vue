# Service acquisition dependency inventory

Status: audit of 25 October 2026, followed by completed Wireless and Charter purchase implementations (see wireless-gain.md and charter-gain.md). General12 City remains closed. Six of seven canonical Services now have scoped purchase implementations; Agency Quarantine remains the missing purchase ability. The historical audit below identified the original gaps; Wireless and Charter were subsequently completed.

## Verified fronts and canonical content

Author viewed apps/web/public/cards/encounters/general/12.webp: successful Influence grants one Service from Reserve OR one random Service from the deck. The card does not limit that reward to the four currently executable Services. SHA256115358cc3d69f05b2783aaeca633dd8712293d2188ec748602869a9cb8202dc9.

| Canonical ID | Printed immediate on-gain effect | Current live purchase support |
| --- | --- | --- |
| asset_private_care | Recover all Health and Sanity; discard | Executed in direct purchase and paid queue |
| asset_silver_twilight_ritual | Retreat Doom1; discard | Executed with unawakened/Doom validation |
| asset_sanctuary | May discard one Condition; discard Service | Owner-private paid queue, optional choice |
| asset_delivery_service | Give any number of Item possessions to one other investigator on any space; discard | Owner-private recipient/Item queue |
| asset_wireless_report | Give any number of Clues to one other investigator on any space; discard | Completed private purchase queue; see wireless-gain.md |
| asset_charter_flight | Move up to two spaces; discard | Completed private purchase movement queue; see charter-gain.md |
| asset_agency_quarantine | Choose a space; each Monster there loses4 Health; discard | Missing; engineEffects[] |

Missing fronts viewed directly: wireless_report.webp SHA256decd5843d62c9afc4bf763b2b236654e1ec42f8d2e20a76814c57620886037a9; charter_flight.webp SHA2568256d49c362bc4594ca10e54b332596047f5826c8dc578b2e59632407bfc5bea; agency_quarantine.webp SHA256fde035aae5dae476cdb3e4c910195e9e287262919345f4ebeb51aed272e03393. Generated effectText agrees with these fronts. Empty descriptors are not executable support.

## Historical caller boundaries at audit baseline7dd4e8b

index.ts acquire_assets_purchase has two paths. A selection containing Sanctuary or Delivery enters advanceSanctuaryPurchase; otherwise its direct loop handles Ritual and Private Care. Both paths place any other selected Asset into the player's holdings. sanctuary-gain.ts has the same fallback. Consequently Charter, Wireless and Agency have neither effect nor unconditional printed discard, including when mixed with Sanctuary/Delivery.

Scratch probe .superpowers/service-dependencies/probe.ts reproduces each direct purchase through public executeCommand with conserved canonical Assets and deterministic successful Influence. Each succeeds, leaves the Service held, opens no decision and consumes the action. Wireless has no held Clues and Agency no Monsters in this fixture: even a zero-benefit gain must discard the Service. Charter has no movement graph in this minimal fixture; absence of discard still proves incomplete execution. This is a known gap, not evidence of a completed ability. No production code or tests were changed by this audit.

General12 is blocked independently at encounter-instructions.ts asset parsing (only Item/Weapon) and encounter-item-rewards.ts terminal reward validation. index.ts's encounter queue delegates Reserve selection/deck search to gainEncounterItem. That helper does not execute on-gain Services. Extending its trait union or filtering rewards to the four supported IDs would violate the actual printed reward.

The paid checkpoint also cannot simply be reused in an encounter: purchaseResume validators require action phase, actionsRemaining and activePlayer; finish handlers call completeAction. An encounter must retain its original card/seat/queue, source origin, physical card outside supply while paused, and once-only encounter completion instead. These are additional dependencies after missing Service abilities, not the only gap.

## Historical recommendation: Wireless Report purchase (now completed)

Recommended next iteration is complete Wireless acquisition through BOTH purchase paths, including mixed paid queue order. This is narrower than Charter's movement timing or Agency's multi-Monster damage/trophy/physical-return integration, and builds on live Delivery decisions and existing physical Clue transfer.

Use a private source-bound recipient then bounded amount choice (zero through held count); any number means an amount of fungible Clues, not selectable hidden face IDs. Give to one other living investigator on any space; no co-location, recipient consent or Trade action. Zero delivery/no eligible recipient still discards the source exactly once. Public player counts and private held:<playerId> physical token arrays must transfer together without RNG or reveal of face IDs. Retain exact physical source, amount/count bindings, recipients, paid pending cards, turn/action state and JSON continuation; revalidate even decline. No gain rewards, pool draw, extra action charge or replay on transfer.

index.ts transferHeldClues already moves physical tokens for accepted Trade. ANSWER_TRADE separately adjusts public counts. That helper alone does not provide Wireless's private decision, source validation, conservation or completion. Its legacy no-physical-pool fallback is not proof of physical correctness. A future implementation should test physical inventories explicitly, shortage/duplicate/tampered bindings, zero and all Clues, remote/defeated recipients, JSON reconnect, ownership/privacy, mixed Services, depleted Asset recycle/refill and shuffle rollback. Reuse or extract only helpers actually called by this live slice; no unused primitive.

After Wireless: complete Charter Flight and Agency Quarantine in separately verified live slices. Then design the encounter-origin Service continuation for every possible reward, Reserve selection/refill versus random-deck search, private physical pending sources, JSON restore and once-only encounter advancement. No Service whitelist, Other World/awakening expansion or family readiness promotion follows from this audit. Cthulhu work is not reopened.

Verification covers the existing combined dirty workspace, not a clean checkout missing historical prerequisite patches. No historical patch is reapplied or staged here.

## Wireless completion follow-up

Wireless live purchases now implement the complete printed transfer and unconditional discard in direct/mixed queues. The original caller/probe and next-Wireless recommendations above are retained as audit history, not current gaps. See wireless-gain.md and 2026-10-25-wireless-gain spec/plan for implementation and verification. Next implementation candidate: actual Charter Flight scan, complete up-to-two-space movement and acquisition continuation; then Agency Quarantine. Encounter Service origin support remains an additional prerequisite.

## Charter completion follow-up

Charter Flight live purchase now has complete private zero/one/two-step movement, unconditional discard and paid queue continuation; see charter-gain.md. Six of seven Services have scoped purchase support. Earlier Charter-missing statements are historical. Agency Quarantine remains missing; encounter-origin Service continuation remains separate and General12 stays closed.

## Agency damage audit follow-up

See agency-dependencies.md for the subsequent Monster-specific audit. Both existing damage callers exclude Wraith, so neither provides its general-defeat reaction. Agency purchase still falls through to held Assets in direct and mixed paths; the next narrow live correction is rejection before loan/payment/mutation, followed by complete Agency damage/reaction design with actual Monster text evidence. This is not seventh-Service support and does not open General12.

## Agency purchase rejection follow-up

Selected Agency now fails before Loan/payment/Reserve mutation in both direct and mixed purchases; see agency-purchase-guard.md. It remains the unsupported seventh Service. No damage implementation, General12 admission or encounter continuation follows from this guard.
