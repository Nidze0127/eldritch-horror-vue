# The Past 06 with Silver Key and Statue

The scan-verified Lore encounter closes the bound Gate before the optional Delay for one random physical Spell. A failed Lore test starts Will; failing Will loses three Sanity, allowing the Statue reaction and the Key's quoted Clue discount. An already Delayed investigator cannot pay the Delay cost. The complete parsed card tree is checked along with existing Key, Statue, physical Clue, Gate and private checkpoint validations; no other card is admitted by this change.

Focused engine tests cover both test branches, the Statue reaction, optional payment and refusal, physical Spell supply, restored state tampering, foreign/replayed decisions and checkpointed random rollback. The two-client room test covers a restored private choice and reconnect after Gate closure. Lint, typecheck, full test and build passed; Playwright default, Norman and Spell configurations passed. Verification covers the combined working tree.

This iteration depends on the pre-existing dirty engine and room foundations. Exact already-applied deltas are recorded in `docs/superpowers/patches/2026-10-30-world06-{index,game-room,silver-room}.patch`; do not reapply them. The patches pass `git apply --reverse --check --unidiff-zero` against the combined working tree. Contexts without an RNG checkpoint cannot restore their external random source.
