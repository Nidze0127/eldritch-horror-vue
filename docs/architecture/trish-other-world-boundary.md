# Trish Other World safety boundary

Trish may allow an investigator on her space to reroll up to two dice when spending a Clue (Fantasy Flight Games, Reference Guide p. 13: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf). The choice is implemented for a non-Norman Silver Key owner as described below. Other investigators remain guarded when a living Trish is on their space, including when no Clues are held: an encounter can grant Clues before a later test. Trish elsewhere or defeated does not trigger this boundary. No card is newly admitted.

Existing restored non-Key encounters can predate this boundary. Applicable tests and active reroll decisions fail closed before rolling or spending; an earlier optional decision can remain blocked when it reaches such a test. This does not establish general protection against arbitrary non-Key snapshot tampering. The remaining non-Key and Norman interactions remain future work.

The integration depends on the pre-existing dirty index.ts and room-test foundations. Exact already-applied deltas are in docs/superpowers/patches/2026-11-04-trish-world-{index,room,keyroom}.patch. Never apply them again. Full checks cover the combined working tree, not the scoped commit alone.

## Silver Key owner continuation (2026-11-05)

A non-Norman Silver Key owner can resolve supported Other World encounters with a living Trish on the same space. A Clue reroll offers each pair of distinct dice as one owner-only choice; the same choice is available for the Key's once-round zero-Clue discount. The Key's separate free Other World reroll still affects one die. Both dice use one payment and roll in index order within the existing Other World random transaction. Individual die events report successes after that die. The Key checkpoint binds the decision, Trish, Gate, physical Clues and content; reconnect resumes the private choice. The public decision count is 16-bit to accommodate pair choices for held-Clue bonus tests. Non-Key and Norman-with-Trish encounters retain the existing conservative guard. No new Other World card is admitted.

The engine and room integrations depend on the pre-existing dirty index.ts and SilverKeyOtherWorld.test.ts foundations. Their exact already-applied deltas are recorded in `docs/superpowers/patches/2026-11-05-trish-key-world-{index,room}.patch`; never reapply them. Verification covers the combined working tree.
