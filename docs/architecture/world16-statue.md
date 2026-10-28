# Other World 16: Silver Key and Grotesque Statue

The scan of Great Hall of Celaeno 16 tests Will, then Lore on success. Successful Lore closes the original Gate; failed Lore loses one Sanity, which the Statue can prevent using the Key's explicit Clue discount. Failed Will offers a one-Clue payment to close the Gate; declining causes Delay. The complete parsed tree is checked on draw and continuation, alongside the existing unique physical artifacts, conserved Clues and private checkpoint. Other cards remain guarded.

The engine and room changes depend on pre-existing dirty foundations in `packages/engine/src/index.ts` and `apps/server/test/SilverKeyOtherWorld.test.ts`. Their exact already-applied deltas are in `docs/superpowers/patches/2026-10-29-world16-statue-{index,room}.patch`; never apply them again. Verification covers the combined working tree rather than this scoped commit alone.
