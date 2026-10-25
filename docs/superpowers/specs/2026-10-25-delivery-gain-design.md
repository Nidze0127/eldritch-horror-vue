# Delivery Service acquisition design

Implement the actual printed Delivery Service (viewed public/cards/assets/delivery_service.webp): immediately give any number of Item possessions to another investigator on any space, then discard this card.

## Approach
Extend the existing private paid purchase queue with recipient then Item selection. Reusing trade offers would incorrectly require co-location, consent and a Trade action; a separate command duplicates existing owner-only decision validation. Selected approach is the queue extension, self-approved under the automation authorization.

## Contract
Exact canonical Service value1, traits service/teamwork, single typed on_gain_give_items_and_discard descriptor. Owner chooses one other living, non-eliminated investigator with a location; no distance restriction. Owner may give zero: explicit Skip delivery at either stage, and automatic completion if no eligible recipient or Items. Multiple Items go to that one recipient atomically. Items include Assets and Artifacts; exclude Trinkets, Allies, Conditions, Spells and Clues. Giving transfers physical cards without executing deck acquisition rewards or resetting round usage ledgers.

Private checkpoint binds owner/phase/turn/action/source, recipient and Item option set through JSON restoration; decisions expose public IDs only. Validate exact source descriptor, complete physical Asset inventory (pending paid cards included), complete Artifact inventory whenever Artifacts are held, catalog/holding integrity and live recipients on accept and decline. Reject tampered/restored offers atomically. Earlier gains available, later paid gains unavailable until queue reaches them. Sanctuary and Delivery may occur in either order; Bank Loan first; action completes once, source discarded/recycled and Reserve fully refilled.

No new packages, commands, trade rules, encounter Service admission, readiness, awakening, Other World or broad possession support. General12 remains closed. Dirty index.ts/GameRoom.test.ts foundations stay outside commit; save exact own already-applied patches.

## Verification
RED/GREEN engine matrix: zero/multiple/mixed Items, remote recipient, recipient legality, privacy/owner/injection, restoration/replay, stale source/holdings/recipient/catalog/supply, multi-buy ordering with Sanctuary, recycle rollback, Artifact reward/round ledger preservation. Real two-peer room reconnect and browser multi-select/skip/reload. Independent fresh-context final review; sequential lint/typecheck/test/build and default/Norman/Spell plus focused browser config.

Self-review: printed source and existing queue/physical callers inspected; complete single acquisition slice. Self-approved 2026-10-25.
