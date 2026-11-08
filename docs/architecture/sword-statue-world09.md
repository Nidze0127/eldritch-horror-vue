# Sword, Statue and Silver Key in City 09

City of the Great Race 09 is admitted when the Key owner holds the unique Sword and Grotesque Statue, subject to the existing exact printed-tree, physical inventory and checkpoint checks. The Sword only affects Combat Encounters; this card has no Sanity loss for the Statue to prevent. Self Trish and other colocated Artifact interactions remain guarded; peer Trish is covered in `peer-trish-statue-world09.md`. Will failure offers the printed Clue payment or Hallucinations; Will success leads to Lore, closing the bound Gate on success or losing two Health on failure.

Tests cover free and paid rerolls, discount usage, physical Clue conservation, source and checkpoint tampering, Gate lifecycle, and private owner reconnect. The room test injects internal JSON state; it does not establish production persistence.

This iteration depends on pre-existing dirty foundations. The exact already-applied changes to `packages/engine/src/index.ts` and `apps/server/test/SilverKeyOtherWorld.test.ts` are stored in `docs/superpowers/patches/2026-11-08-sword-statue-world09-{index,room}.patch`. Do not reapply them. Verification covers the combined workspace rather than this commit in isolation.
