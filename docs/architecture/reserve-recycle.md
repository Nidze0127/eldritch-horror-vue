# Reserve refill and immediate Asset recycling

Existing four-card refill callers now share `refillAssetReserve`: normal purchase, buy-nothing Reserve discard, replacement investigator starting possession removal, and Service queue completion. Empty Asset deck recycling runs before drawing and after every final draw, even when Reserve is already full. Only top cards needed to reach four enter Reserve. Placing a Service in Reserve never executes its on-gain text. An exhausted deck and discard leave a short Reserve.

The helper reuses existing `recycleEncounterAssets` exact-permutation handling. It operates inside existing cloned command transactions; missing/invalid shuffle input rejects the whole command without spending the action, losing pending decisions or changing original physical cards. Legacy fixtures without an Asset deck retain their previous behavior. Existing Acquire Assets refill call timing is preserved; this change fixes empty-deck recycling rather than redesigning the Service queue. Encounter Item rewards already recycle before/after their single replacement and remain unchanged.

Actual server purchase, optional discard and pending Service decisions now use its existing full random context, allowing physical recycling in production rather than only deterministic fixtures. Replacement already used that context. No wire shape or hidden-deck exposure changed.

Sources: publisher Reference Guide printed p5 Discarding and p10 Reserve read from the existing local publisher PDF. Green15 Driven to Bankruptcy front inspected: entry discard, placement prohibition, Reckoning self-discard plus top four Assets. It remains unsupported; no content whitelist, Mythos coverage change, package or readiness promotion. Its complete lifecycle and multi-Ongoing Reckoning remain the next candidate.

Tests: `packages/engine/test/reserve-recycle.test.ts` and real two-peer `apps/server/test/ReserveRecycle.test.ts`; existing engine/Charter fixtures now assert the corrected physical zones. Verification and final review are recorded in docs/superpowers/plans/2026-10-26-reserve-recycle.md.

Historical dirty index.ts/GameRoom.test.ts foundations are not included in this commit. Only exact own already-applied deltas are stored in docs/superpowers/patches/2026-10-26-reserve-recycle-{index,GameRoomTest}.patch. Never apply twice. Full checks cover the combined workspace, not a clean checkout without historical applied prerequisites.
