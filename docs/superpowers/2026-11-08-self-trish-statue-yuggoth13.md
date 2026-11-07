# Self Trish, Sword, Statue and Silver Key on Yuggoth 13

The existing exact-tree Yuggoth 13 admission now permits its Key owner to be Trish while holding the unique Sword and Statue. A second living colocated Trish remains excluded. The card's Will and Lore tests, Gate closure and Sanity loss were checked against the local card scan; the Statue may prevent the latter by spending a Clue. The Key's discount and Trish's two-die reroll retain the established project interpretation.

The engine tests exercise canonical Trish and her starting .45, physical Clue expenditure, two-die rerolls, Gate return, prevention, consumed discount, peer rejection and corrupted checkpoint/source rejection. The two-client room test checks private choices, foreign commands and reconnect after internal JSON injection; it does not establish production persisted restoration. The checkpoint's known complete-provenance-removal limitation remains.

This iteration depends on the pre-existing dirty engine and room foundations. The exact integration deltas are already applied and recorded in `docs/superpowers/patches/2026-11-08-self-trish-statue-yuggoth13-{index,room}.patch`; do not reapply them. Reverse checks pass. Verification covers the combined working tree, not the scoped commit in isolation.

Verification: lint/typecheck/build 5/5, full test 8/8 on retry (server 566); the first full run failed Bankruptcy.test.ts:54 with an empty synchronized Reserve. Other World room tests 147/147, Playwright Chrome default 7/7, Norman 4/4, Spell 2/2. The last two boundary tests were added after the full test run and passed separately. Independent review found no substantive defects.
