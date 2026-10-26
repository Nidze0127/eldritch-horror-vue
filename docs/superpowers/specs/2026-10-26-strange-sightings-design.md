# Strange Sightings complete lifecycle

Implement verified green10 as the first supported Ongoing Mythos card. Actual front inspected this run: investigators cannot perform Rest actions; Reckoning discards this card. Prior dependency audit and publisher Reference Guide p9/p16 remain the rule source.

## Approaches and decision
Detached Rest flag loses source ownership and disposal timing. General Ongoing DSL introduces unsupported rules. Selected: exact green10 descriptor plus public `ongoingMythosCardIds` and `mythosDiscardIds`, separate from current card and private staged deck. Arrays are optional for legacy saves, normalized on public conversion. Discard order is already revealed information and is public; never recycle it. Setup-excluded cards are outside these collections.

## Contract
Only exact green10/green/ongoing with three canonical icons and `prevent_rest_discard_on_reckoning` may activate after all icons, by authenticated Lead with no pending resolution. Finish opens normal replacement timing while retaining source. Events finish into public discard; green10 enters discard only on Reckoning. Reject duplicate/overlapping deck/current/ongoing/discard identities and unsupported Ongoing sources atomically before effects or RNG. Legacy absent arrays mean empty history, without inventing past discards.

REST derives its restriction from retained identity before recovery/action consumption/choices, for every investigator. Other recovery stays unchanged. Reckoning preflights all existing unsupported categories before disposing green10 at Mythos stage, before Condition rolls; retains current yellow card/cursor progression. JSON restore, round transitions, reconnect and repeated commands never reactivate/recycle source.

Carry collections through engine isolated public projections, protocol, schema, server conversions and client initial/change/reconnect/room-switch synchronization. Show active fronts and restriction outside Mythos phase; removal follows server state. No new command/dependency, other Ongoing/rumor rules, possession/awakening support or readiness promotion.

## Verification
Engine RED/GREEN lifecycle/atomic malformed state/ownership/timing/REST/Condition ordering/exhaustion/projection tests; content exact descriptor validation; real two-peer activation/reconnect/disposal/private-deck tests; browser activation/reload/Rest denial/removal plus serial default/Norman/Spell configs. Final lint/typecheck/test/build sequential. One independent clean-context reviewer.

Self-reviewed and self-approved under explicit automation delegation. Existing dirty index/test foundations remain outside commit; exact own already-applied deltas saved and reverse-checked. Checks certify combined workspace.
