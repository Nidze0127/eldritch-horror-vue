# Self Trish with Sword and Silver Key in Yuggoth 10

The locally scanned Yuggoth 10 has an Influence test: on failure, spend a Clue or lose two Sanity; on success, a Lore test closes the encountered Gate or costs one Sanity. The scanned Sword affects Combat Encounters. Trish's reroll ability is described in the [FFG Reference Guide, p. 13](https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf). Their combined application here is an inference from those rules.

The exact-tree Sword guard now admits the Key owner as Trish for Yuggoth 10 without Statue. Self Trish with Statue, Norman with peer Trish, and other same-space Artifacts remain guarded. Existing source uniqueness, physical Clue inventory, checkpoint and Gate binding remain in force. Complete removal of checkpoint provenance remains a known limitation, as documented in `docs/architecture/silver-key-checkpoint-evidence.md`.

The engine tests cover physical and discounted two-die rerolls, the subsequent physical cost, both tests and Gate lifecycle, JSON restoration, unauthorized decisions and checkpoint/source/Clue/Gate tampering. The real two-client test covers private options and reconnect. Independent review found no remaining actionable issue.

This change depends on pre-existing dirty engine and room-test foundations. Exact already-applied deltas are `docs/superpowers/patches/2026-11-05-self-trish-sword-yuggoth-{index,room}.patch`; never reapply them. Both pass `git apply --reverse --check --unidiff-zero`. Verification covers the combined working tree, not the scoped commit alone.

Verification: sequential lint, typecheck, test and build passed; real Other World room tests 71/71; Playwright default 7/7, Norman 4/4 and Spell 2/2. Sandboxed socket testing failed with `MatchMakeError: fetch failed`; the outside-sandbox run passed. Tooling emitted existing npm, Nuxt and unhandled-message warnings.
