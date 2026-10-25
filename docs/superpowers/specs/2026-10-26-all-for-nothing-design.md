# All For Nothing design

26 October 2026. Baseline 4e83e32 plus historical dirty prerequisites. Self-reviewed and self-approved under the automation's explicit delegation.

## Intent and source
Implement the complete yellow12 Event after its printed icons. Author visually inspected apps/web/public/cards/mythos/mythos_yellow_12.webp: shuffle a solved Mystery back unless investigators as a group spend Clues equal to half investigator count; with no solved Mysteries advance Doom one instead.
Official Reference Guide https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf pp4/8 assigns final group decisions to Lead, p10 rounds half upward, p11 prohibits spending last Sanity, p13 allows Norman substitution whenever he could spend a Clue. Returned Mysteries cease counting as solved (p8). Existing investigator-count convention uses all seats, not only living seats.

## Approaches
Choose one atomic Lead-owned group decision, following That Which Consumes. Options identify public contributor/count ordinals, never physical private Clue identities; select exactly ceil(seats/2) payment units OR one solved Mystery. Norman may contribute his once-round one-Sanity substitute when available; use existing shared ledger. This preserves final Lead group authority and generic multiselect UI without partial payment.
Alternative provisional individual contributions needs extra cursor/escrow/cancellation states without changing the group's final authority. A payment-only or Mystery-only partial Event would violate printed text; rejected.

## Behavior and boundaries
Bind private original card/icon cursor/Lead/seat order/round/solved list/active Mystery/deck snapshot/decision ID/options. Validate full physical Mystery catalog partition and existing physical Clue holdings/counts before offering and resolving. Living investigators may pay from any space; defeated/eliminated holdings cannot pay. Validate exact restored decision, options and inventories even on return branch. No physical Clue face IDs go to other players.
Payment commits atomically; move exact held Clues to discard, recycle if pool empty using existing helper semantics; Norman Sanity is payment, never preventable loss, cannot be last Sanity. Do not spend any resource for return choice; remove only selected solved Mystery and shuffle into private deck, preserve active Mystery/progress/target. Validate shuffle as exact permutation and retain RNG rollback. With no solved Mysteries advance Doom1, Azathoth zero loses; reject other awakening as existing boundaries require. Complete Event once into existing replacement window. Existing ownership/stale command and projection remain authoritative.
No new packages, intents, awakening, random ambush or unrelated possession support. Historical dirty originals excluded; save exact own applied patch and reverse-check, never reapply.

## Acceptance
RED/GREEN normal/group/odd-count payment, Norman reuse/unavailable/last Sanity, failed/under/over/mixed selections, return each Mystery, no-solved Doom/awakening, physical conservation/recycling, invalid inventory/shuffle and RNG rollback, JSON checkpoint/card/Lead/order/options/deck/source substitution, owner/stale/repeat denial and two-client reconnect/private projection. One independent fresh reviewer; sequential repository checks and default/Norman/Spell Playwright.
