# Underworld 18 with Sword and no Silver Key

A non-Norman investigator with the unique Sword and no Silver Key may resolve the exact scan-verified Underworld 18 tree without a colocated Trish or other Artifacts. After failed Influence, the investigator may discard an Item possession, including Sword, to close the original Gate; refusal loses one Health and gains an Injury. Successful Influence leads to Will, which closes the Gate on success or loses one Sanity on failure. Sword has no combat effect in this encounter.

The private Sword Other World checkpoint binds the encounter, choices, sources, physical Clues and Gate. Surviving Sword ownership or a Sword payment option requires the checkpoint. Complete removal of every provenance signal is not authenticated. Existing exclusions and exact-tree validation remain in force.

The two-client reconnect test injects room state and checks owner-only choice, rejection of a missing checkpoint and completion; it does not establish durable persisted-snapshot restoration. The index and room test were already dirty: their exact changes are saved as already-applied `docs/superpowers/patches/2026-11-19-nonkey-sword-world18-{index,room}.patch`. Never reapply them. This change depends on the existing dirty foundations; checks cover the combined workspace rather than this commit in isolation.
