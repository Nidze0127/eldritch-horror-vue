# Wireless Report purchase design

Status: self-reviewed and self-approved under explicit automation authorization, 2026-10-25.

Implement the complete printed Wireless Report immediate purchase effect: give any number of Clues to one other investigator on any space, then discard this card. Actual wireless_report.webp viewed directly; canonical value1, Service—Teamwork. Both direct purchases and mixed paid queues must execute it. No encounter Service admission, Trade consent, co-location requirement, action surcharge, RNG for transfer or dependency additions.

## Approaches

A separate direct-purchase branch would duplicate paid completion/recycling and miss mixed Services. Reuse Delivery's Item IDs would expose physical Clue identities. Chosen: extend existing private purchaseGain with Wireless recipient/amount bindings and two owner-only encounter_choice continuations. Amount options are decimal counts 1..held count; explicit skip means zero. Existing UI buttons suffice with an explicit Skip transfer button. This is the author's choice under standing self-approval authorization.

## Contract

The source remains a pending physical purchase, never a holding. Validate exact canonical descriptor and unique supply including pending paid cards before charging and before either accepting or declining. Validate full canonical physical Clue conservation and public/private count agreement; no legacy no-pool fallback. Owner and recipients are living, non-eliminated investigators on a space. Bind owner Clue token order, each eligible recipient's held order/count, recipient IDs, selected recipient, paid source, decision, phase, turn and action count. JSON/room clone preserves private checkpoint. No token face IDs enter options/events/projection.

Transfer private held arrays together with public counts, without gain effects, spending or draw. Extract the existing Trade transfer helper unchanged for actual reuse; Wireless validates strictly first. Zero holdings/no eligible recipients auto-completes with source discard. Other choices reject stale/corrupt state including decline. Mixed gain order is retained, one final action charge; source discard/recycle/refill is atomic with rollback if shuffle fails. Earlier/later Sanctuary and Delivery remain executable.

## Verification

RED→GREEN engine tests: partial/all/zero, no recipients/Clues, physical conservation, malformed supply/catalog, stale counts/token bindings/turn/source/recipient even on decline, owner privacy and JSON restore, mixed gain order, refill/recycle rollback. Real room: both choice stages survive JSON and reconnect, guest rejected, counts synchronized, no private faces/checkpoint leaked, stale replay rejected. Browser: owner reload then accept/skip. Final sequential lint/typecheck/test/build and default/Norman/Spell plus Wireless Playwright. One independent fresh-context reviewer, material findings reproduced RED then fixed.

## Self-review

Checked actual scan, both callers, strict physical helper, clone/public projection and queue completion; no unsupported descriptor whitelist. All requirements mapped to plan. Approved for inline implementation in current directory/branch.
