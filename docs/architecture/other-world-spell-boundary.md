# Other World Spell continuation boundary

Great Hall 20's scan gives a random Spell before the Influence test. Its other branch gains Hallucinations before a Will test. This card remains untranscribed and unsupported: a newly held Spell can interact with the remaining encounter, and the existing continuation guard cannot yet resolve all applicable Spell windows. Do not filter the random physical Spell or admit the card merely by adding its content.

At the initial Other World draw, the engine now rejects instruction trees in which a Spell gain is followed by another instruction or effect, including through nested branches. This conservative boundary treats even an empty subsequent node as a continuation. It does not protect restored non-Key queues or other encounter types, and it does not implement the printed card. Existing terminal Spell rewards on cards 01 and 06 remain available.

The integration line in the already-dirty `packages/engine/src/index.ts` is recorded as an **already-applied** patch at `docs/superpowers/patches/2026-10-30-world-spell-boundary-index.patch`; never apply it again. This iteration depends on the existing dirty foundation and checks cover the combined working tree, not this commit alone.

Next: establish the printed timing of relevant Spell windows and implement a playable post-gain continuation with checkpoint, Gate and physical inventory integrity, random rollback, and real room privacy/reconnect coverage before transcribing and admitting card 20.
