# Norman, Sword and Silver Key in Lost Carcosa 17

The printed encounter tests Will, then Lore: either Lore success closes the encountered Gate; failure after Will success loses one Sanity, while failure after Will failure loses two Health. Sword applies only to Combat Encounters, absent here. The admitted slice is Norman holding unique Sword and Silver Key without Statue or Trish; foreign Artifacts remain guarded. Existing exact-tree, physical inventory and checkpoint validation remain required.

The engine tests cover both Gate closure branches, losses, Norman's once-round Sanity reroll, physical Clue and Key options, tampering before RNG, and excluded combinations. The room test exercises owner reconnect, foreign rejection, replay and privacy through an injected internal state; it does not establish production persisted restoration. Independent review verified the scans and asked for additional closure and atomicity tests, which were added.

This change depends on pre-existing dirty foundations in `packages/engine/src/index.ts` and `apps/server/test/SilverKeyOtherWorld.test.ts`. The exact integration deltas are already applied and saved in `docs/superpowers/patches/2026-11-09-norman-sword-world17-{index,room}.patch`; never reapply them. Verify with `git apply --reverse --check --unidiff-zero`. Checks cover the combined workspace, not an isolated checkout of this commit.
