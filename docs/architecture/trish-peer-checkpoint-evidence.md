# Trish peer consent checkpoint evidence

For non-Key Other World encounters, surviving `trish-clue:` or `trish-norman:` options and peer request or approval evidence require the private Trish encounter checkpoint. The check runs before continuation or internal room state application, so stripping investigator identities, the marker and the seal while retaining that evidence fails closed. Real peer consent tests cover physical Clue and Norman Sanity paths; existing Key and non-Key continuations remain supported.

This is bounded consistency checking, not snapshot authentication. Removing every identifying signal, including consent evidence, can make a modified snapshot indistinguishable from a legitimate one. A declined peer response may retain only an ordinary one-die option. The room test exercises the internal state boundary and live reconnect, not production persisted snapshot restoration.

The room test depends on the pre-existing dirty `apps/server/test/SilverKeyOtherWorld.test.ts` foundation. Its exact delta is recorded in `docs/superpowers/patches/2026-11-07-trish-peer-evidence-room.patch`; it is already applied and must never be reapplied. Verification covers the combined working tree.
