# Silver Twilight Aid reward dependencies

Status: audit only, 25 October 2026, source baseline153c228 plus historical applied workspace prerequisites. mythos_yellow_04 remains transcription_pending and has no executable effect. Mythos coverage remains19/51 scoped printed texts; no readiness promotion.

Author viewed apps/web/public/cards/mythos/mythos_yellow_04.webp directly. SHA256683e1ff2d2bd2e98622519d83411ef1dc034ee69d7922d88bbcd4c677ee1ce3d. Printed Event: each investigator may do ONE of gain1 Clue, gain1 Asset, gain1 Spell. Optionality requires a skip choice; it does not permit removing one of the three reward categories.

| Path | Existing implementation | Missing caller integration |
| --- | --- | --- |
| Clue | index.ts gainCluesFromPool handles held physical tokens, discard recycling, shortages and public count/event | Card-bound per-seat choice and exactly-once completion; use server Mythos RNG, not a client-authored result |
| Spell | spells.ts gainSpell random validates conserved physical copies, avoids duplicate held kinds and emits public fronts | Card-bound per-seat choice, JSON/reconnect continuation and random context; granting does not enable casting |
| Asset | No unrestricted gain helper found. gainAllyAssetFromDeck searches only Allies; gainEncounterItem searches Item/Weapon or selects Reserve Items | Actual unqualified draw plus every reachable immediate Service gain, origin-bound pending physical ownership and completion |

The canonical card descriptor in packages/content/src/mythos.ts is deliberately absent. Existing advanceMythosIcon rejects its text as MYTHOS_EFFECT_UNSUPPORTED after icons; no partial choice is exposed.

## Why the purchase queue cannot simply be called

sanctuary-gain.ts PurchaseGainCheckpoint records player, turnNumber/actionsRemaining, remaining/active physical Assets and private decisions. sanctuaryResumeValid requires action phase, active player, positive unchanged actions and exact pending supply. Delivery, Wireless and Charter resume validators impose the same action-origin constraint. Their RESOLVE_DECISION handlers in index.ts end with completeAction(acquire_assets). advanceSanctuaryPurchase emits source reserve and refills Reserve. An Asset reward from the deck must not spend an action or refill Reserve as if purchased.

All pending cards must remain conserved while a gain pauses. Existing purchaseSupplyValid includes pending cards; gainEncounterItem's supply validator does not account for a new Mythos queue. A new queue therefore also needs explicit private clone/projection and restoration validation, not just a new continuation string.

Six of seven Services have scoped live purchase support: Private Care, Silver Twilight Ritual, Sanctuary, Delivery Service, Wireless Report and Charter Flight. Agency Quarantine remains unsupported and is rejected before payment; see agency-purchase-guard.md. The other six implementations do not imply a Mythos-origin implementation. An unrestricted Asset reward can reach Agency as well as a Service that pauses for a private choice. Granting one as an inert holding, silently skipping it, or filtering the deck to six supported IDs would alter the printed reward.

## Required implementation boundary

A complete Silver Twilight Aid slice must preserve original card/icon cursor, ordered living investigator seats, optional single reward, current seat, exact private decision binding and remaining progression through JSON/reconnect. A paused Service must finish and discard before that seat advances. No Acquire Assets action, purchase budget, Bank Loan, Reserve refill or held-card ability activation follows from this Event. Restore validation must derive activation from the actual authoritative current card as well as private markers, following Buying Information's stripped-marker regression.

The unresolved Asset dependency is a gain continuation that distinguishes purchase versus Mythos origin and completes every reachable printed immediate effect. Agency needs its separately documented Monster reaction evidence; that gate applies locally. No generic gain API should be added without a live caller and restoration tests, and no whitelist should be used to claim yellow04 complete.

Next implementation decision: do not start yellow04 with only Clue/Spell branches while Asset is missing. Select an independent source-backed Mythos slice, or a complete live prerequisite for the gain continuation whose scope does not claim Agency support. Actual other fronts viewed in this audit include No Peace For The Fallen (green12): discard possessions on defeated sheets, return tokens/sheets to box, then Lead gains Cursed. Before selecting it, audit physical defeated Clue/Asset/Artifact/Spell disposal and whether boxed investigator identities must stay unavailable; current used-investigator checks derive from players plus defeated sheets, so deleting sheets alone is not sufficient evidence of correct box semantics. This is a candidate, not an approved design or implemented effect. Agency must not cause repeated global no-op runs.

Verification applies to the combined dirty workspace. Historical patches are already applied and must never be applied twice. This audit edits no gameplay source and needs no new source patch.
