# Peer Trish with Sword and Statue in Great Hall 16

The exact verified Great Hall 16 tree now permits a living co-located Trish to offer her optional two-die Clue reroll to the Silver Key owner holding the unique Sword, with or without the Grotesque Statue. The Sword is relevant only in Combat. The card's failed Will branch offers a Clue to close the encountered Gate or delay; failed Lore loses one Sanity, which the Statue may prevent. This combination follows from the individual card texts and the Reference Guide's Trish ruling, not a printed combined example.

The engine tests cover consent and refusal, a physical Clue, fresh consent on the second test, Statue prevention, Gate return, JSON restoration and rejected altered checkpoints, sources and peer location. A two-client reconnect test checks private consent, unauthorized commands and Gate completion. As documented in `silver-key-checkpoint-evidence.md`, complete removal of checkpoint provenance remains a limitation; production persisted-snapshot restoration is not established.

The engine and room files were already dirty. The accompanying patches record this iteration's exact **already-applied** changes; do not reapply them to this workspace. This scoped commit depends on pre-existing dirty foundations, and verification covers the combined workspace rather than this commit alone.
