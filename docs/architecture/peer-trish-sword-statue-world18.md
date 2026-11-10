# Peer Trish, Sword and Statue in Underworld 18

A co-located Trish may consent to assist the Silver Key owner during the exact verified Underworld 18 encounter with the unique Sword and optional Statue. The checkpoint and physical Clue ledger protect the consent and subsequent payment; a spent Key discount cannot be reused for Statue. A failed Influence test can close the bound Gate by discarding any of the three Items. Norman with peer Trish remains unsupported for this combination, as do foreign Artifacts and altered encounter trees.

The original encounter and Artifact scans and the local Trish ability were independently reviewed. Engine tests cover consent, rejection, physical Clue and shared discount, checkpoint and Gate tampering, all three Item payments, and Norman exclusion. The two-client reconnect test checks private consent, unauthorized input, checkpoint rejection, physical payment and Gate closure. It injects a serialized internal state and does not establish restoration from production persistent storage.

This scoped commit depends on the pre-existing uncommitted engine and room foundations. Exact changes to those already-dirty files are stored as **already-applied** patches `docs/superpowers/patches/2026-11-10-peer-trish-world18-{index,room}.patch`; do not reapply them. Verification covers the combined workspace, not an isolated checkout.
