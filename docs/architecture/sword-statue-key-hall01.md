# Sword, Statue and Silver Key in Great Hall 01

The verified Great Hall 01 tree supports one non-Norman, non-Trish Silver Key owner holding the unique Sword of Saint Jerome and Grotesque Statue. Sword has no effect in this combat-free encounter. Statue can prevent the printed Sanity loss by spending a physical Clue or the unused Key discount. The exact tree, physical sources and Clues, Gate and private checkpoint remain validated. Other Artifacts and Norman or Trish with this combination stay unsupported.

Engine tests cover both losses, both printed Clue payments, prevention and decline, rewards, Gate lifecycle, source and checkpoint corruption, and replay. A real two-client reconnect test checks owner-only prevention and rejects a corrupt checkpoint; its injected inventory does not prove starting possessions or durable persistence. Complete removal of checkpoint provenance remains a known limitation.

This scoped commit depends on the pre-existing uncommitted engine, room and boundary foundations. Its exact integration changes are already applied in the accompanying patches; never reapply them. Verification covers the combined working tree, not an isolated checkout.
