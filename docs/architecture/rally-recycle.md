# Rally immediate Asset recycling

Rally's sole Ally gain caller now reuses recycleEncounterAssets before its bottom-first search and after removing the reward. A restored empty deck first shuffles its discard into a new deck; receiving the final deck card immediately replenishes the private deck. No-Ally searches still shuffle and complete without a reward. Reserve and holdings remain unavailable. Invalid recycling shuffles or missing recycling RNG reject the complete Event transaction without publishing a gain; the existing ordinary search shuffle contract is unchanged.

Source: actual yellow05 scan inspected, publisher Reference Guide printed p5 Discarding and p6/p10 gain/Search read from the locally available publisher PDF. No new content/readiness, API or generic RNG validation. Eight deterministic live-caller cases and two real-peer cases cover pre/post lifecycle, restored owner authorization, retry, conservation, private order and once-only completion.

See docs/superpowers/plans/2026-10-26-rally-recycle.md for verification. Historical dirty index.ts/GameRoom.test.ts foundations remain outside this iteration's commit. Its exact own already-applied patches are docs/superpowers/patches/2026-10-26-rally-recycle-{index,GameRoomTest}.patch; never apply twice. Checks certify combined workspace rather than a clean checkout without prerequisite patches.
