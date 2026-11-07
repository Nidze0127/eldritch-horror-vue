# Peer Trish record checkpoint evidence

A surviving `trishPeer` record in a pending Other World encounter now requires the applicable checkpoint even when investigator identities, marker and seal were removed. This includes a declined Clue reroll whose fallback is the otherwise ordinary `die-0` option. A valid Key encounter continues to use its Key seal; a valid non-Key peer encounter uses its Trish seal. This checks surviving evidence, not arbitrary snapshot authentication: deleting every provenance signal remains indistinguishable from an ordinary encounter.

The two-client test exercises rejection at the internal room state boundary and continuation with a physical Clue. It does not demonstrate production persisted-snapshot restoration. The room test depends on the existing dirty foundation; its exact already-applied delta is `docs/superpowers/patches/2026-11-07-trish-peer-record-room.patch`. Never reapply it. Verification covers the combined working tree.
