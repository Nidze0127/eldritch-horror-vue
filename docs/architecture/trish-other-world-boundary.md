# Trish Other World safety boundary

Trish may allow an investigator on her space to reroll up to two dice when spending a Clue (Fantasy Flight Games, Reference Guide p. 13: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf). That choice is not implemented for Other World tests. A living Trish on the encounter investigator's space therefore blocks the draw, including when no Clues are held: an encounter can grant Clues before a later test. Trish elsewhere or defeated does not trigger this boundary. No card is newly admitted.

Existing restored non-Key encounters can predate this boundary. Applicable tests and active reroll decisions fail closed before rolling or spending; an earlier optional decision can remain blocked when it reaches such a test. This does not establish general protection against arbitrary non-Key snapshot tampering. The complete ability and a playable, serializable continuation remain future work.

The integration depends on the pre-existing dirty index.ts and room-test foundations. Exact already-applied deltas are in docs/superpowers/patches/2026-11-04-trish-world-{index,room,keyroom}.patch. Never apply them again. Full checks cover the combined working tree, not the scoped commit alone.
