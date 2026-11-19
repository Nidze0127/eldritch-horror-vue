# Peer Trish and third-party Gate Box in Dreamlands 07

A non-Norman Silver Key and Sword owner can resolve the exact Dreamlands 07 encounter with a living colocated peer Trish and a different living colocated holder of the unique Gate Box. The Box adds one die to both tests; its holder gains no Clue when another investigator closes the Gate. Trish's consent, physical Clue and Silver Key discount remain separate. The owner holding Grotesque Statue in this combination remains unsupported.

The encounter tree, physical sources, Gate and checkpoint remain validated. Engine tests cover consent/refusal, both payments, both failure branches, closure, altered sources, tree and checkpoint. A three-client reconnect test exercises private consent and the internal validation boundary using injected inventory; it does not establish setup or durable snapshot restoration. Complete removal of Key provenance signals remains the limitation described in silver-key-checkpoint-evidence.md.

This change depends on pre-existing dirty working-tree foundations. Its exact integration deltas are stored as already-applied patches in docs/superpowers/patches/2026-11-19-peer-third-box-{index,room}.patch; never apply them again. Verification covers the combined workspace, not the scoped commit alone.
