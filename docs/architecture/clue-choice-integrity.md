# Chosen Clue destination integrity

A restored encounter choice now rejects inherited map properties and entries without a location type, even when a zero-amount Clue instruction performs no spawn. Existing valid choices remain unchanged. The regression uses synthetic zero-amount content and a modified saved decision; it does not establish that an ordinary client can forge the server-owned decision or authenticate the entire saved encounter queue.

The engine index already had uncommitted foundations. The exact already-applied change is in `docs/superpowers/patches/2026-10-29-clue-choice-index.patch`; do not reapply it. It depends on the existing working-tree foundation. Verification covers the combined workspace, not this scoped commit alone.
