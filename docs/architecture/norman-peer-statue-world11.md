# Norman and peer Trish with Sword and Statue in Great Hall 11

The scan-verified Great Hall 11 has no combat or Sanity loss. The existing exact-tree and unique physical source guards now allow Norman to hold the Sword, Statue and Silver Key while a colocated Trish offers her consent. The existing payment ledger and private checkpoint still govern Sanity, physical Clue and Key use, and the bound Gate follows the original lifecycle. The Reference Guide's Trish ruling and previously documented card scans support the constituent interactions; this combination is an inference from those rules.

The focused tests cover consent and refusal, Norman Sanity and physical Clue payments, Key discount, fresh consent, source and checkpoint tampering, and Gate return. A two-client reconnect test covers private consent and unauthorized responses. The independent reviewer found no implementation defect and requested additional Statue and Norman-state tampering coverage, which was added.

The engine and room files were already dirty. Their exact already-applied deltas are in `docs/superpowers/patches/2026-11-06-norman-peer-statue-world11-{index,room}.patch`; never reapply them. This change depends on the existing dirty foundations; verification covers the combined workspace, not this commit in isolation. Complete removal of checkpoint provenance remains a known limitation.
