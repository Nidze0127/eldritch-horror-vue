# Other World 03: Silver Key and Grotesque Statue

City of the Great Race 03 tests Lore (-1). Success closes the encountered Gate before a Will test that can grant one physical Clue. Failure offers a one-Clue payment; declining loses two Sanity and grants Paranoia. The complete parsed tree is checked at draw and continuation. Existing physical Clue and Condition validation and the private encounter checkpoint remain in force.

The engine and room changes depend on pre-existing dirty foundations in `packages/engine/src/index.ts` and `apps/server/test/SilverKeyOtherWorld.test.ts`. Exact already-applied deltas are in `docs/superpowers/patches/2026-10-29-world03-statue-{index,room}.patch`; never apply them again. Verification covers the combined workspace, not the scoped commit alone. The pre-existing untracked `silver-key-city03-statue.test.ts` is retained outside the commit.
