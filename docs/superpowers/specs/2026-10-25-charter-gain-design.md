# Charter Flight live purchase

Complete the printed value1 Service: immediately move up to two spaces, then discard. Author viewed apps/web/public/cards/assets/charter_flight.webp, SHA2568256d49c362bc4594ca10e54b332596047f5826c8dc578b2e59632407bfc5bea. Canonical content currently has no executable descriptor; both purchase paths retain it inertly.

## Approaches and decision

Reusing TRAVEL would charge another action, use tickets and enforce Travel's once-round limit. Enumerating destination-only choices loses the explicit path and intermediate position. Selected: up to two owner-private adjacent-space decisions in the existing paid Service queue. Each accepted step updates authoritative position; Stop completes at zero or one, second step completes automatically. Any path type is legal, tickets unchanged. Movement may enter/pass Monsters; no combat outside encounter timing. Returning to origin is legal. Detained cannot move; zero movement still discards.

Source: official [Reference Guide](https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf), golden rule/paths/Travel: connected spaces define steps, cannot effects prevail, tickets belong to Travel. Existing condition catalog supplies Detained's explicit prohibition. Engine has no general movement reaction hook; existing TRAVEL updates position directly. No new investigator/passive implementation is implied.

## Contract

Exact unique value1/service/descriptor with amount2 is required before payment, including restored choices. Private checkpoint binds original location, path (maximum two adjacent steps), held Conditions and Delayed flag, plus existing source/card/turn/action/remaining queue bindings. Recompute legal neighbors from typed routes, never accept arbitrary destinations or rely on presentation coordinates. Validate options, owner, phase, turn, source conservation, no conflicting test/trade/rest and current position even for Stop. Detained or an isolated valid space auto-discards without a decision. Missing/unknown location fails before payment. JSON restoration continues without repeating movement/discard/action. Decision IDs must be fresh per step.

Use a typed movement event with sourceAssetId; do not report an extra Travel action. Preserve sequential paid Service order, Reserve refill/recycling, rollback on invalid shuffle, tickets and performed Travel. Owner-only choices; public position/events reveal no private supply. No new packages, encounter Services, General12 admission, Agency, awakening or readiness promotion.

## Verification

Public executeCommand tests: 0/1/2 steps, all route types/reverse edges/return, non-neighbor/third-step rejection, tickets and Travel limit independence, Monsters, source/descriptor/position/Conditions/turn/action/options tampering even Stop, missing map, Detained, isolated space, JSON both stages, ownership/privacy, mixed Sanctuary/Wireless/Delivery queue, depleted deck conservation and rollback. Real room reconnect/JSON/guest denial at both stages, public position sync and stale replay. Required sequential lint/typecheck/test/build and default/Norman/Spell Playwright. One final independent clean-context reviewer.

Self-review: complete live caller, no dormant primitive or ID whitelist. Self-approved under explicit automation authorization; no question/approval gate remains.
