# Other World 08 with Silver Key and Statue

The scan-verified The Future tree is supported for the Silver Key owner holding the Grotesque Statue: Will success leads to Lore and closes the encountered Gate or loses two Health; Will failure leads to Strength and may gain Amnesia. The exact complete parsed tree must match, and existing physical Key, Statue, Clue, Gate and private checkpoint validations apply. The card has no Sanity loss or Clue cost, so the Statue does not react.

Engine tests cover all four outcomes, physical Amnesia conservation, foreign and replay rejection, restored queue, Gate and Statue corruption, and changed content. A two-client room test covers private Lore choice, JSON restoration, foreign rejection, reconnect and Gate recycling. Lethal Health loss is not specifically covered in this combination.

The source and room test already had uncommitted foundations. Exact deltas are recorded in `docs/superpowers/patches/2026-10-29-world08-index.patch` and `docs/superpowers/patches/2026-10-29-world08-room.patch`; they are already applied and must not be applied again. Verification covers the combined working tree, not the scoped commit alone.
