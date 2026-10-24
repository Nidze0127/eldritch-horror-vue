# Standard board combat held Artifacts

Historical boundary below; the completed Statue ability and current applicability are documented in [statue-ability.md](statue-ability.md). Cthulhu3 Sea still remains separate.

The live FIGHT_MONSTER applicability guard now checks held Artifacts as well as Assets. It reuses supportsEncounterArtifacts with empty instructions: standard board combat has no Item selection/ambush node. Only the unique canonical Ruby with the exact implemented one-Sanity/one-action descriptor is admitted. Unsupported IDs (including Grotesque Statue), duplicate physical copies in deck/holders/defeated sheets, duplicate definitions and altered effects reject before Horror dice. The existing restored combat validator invokes this same guard even for prevention decline, before Strength RNG or damage.

Ruby grants no combat modifier and retains its physical card/action usage; colleague Whiskey/Bandages reactions, private owner decisions, JSON/socket reconnect and Monster conservation are unchanged. This closes a demonstrated silent-ignore boundary; it does not implement Statue, other Artifact effects, Artifact Item discards, ambush applicability or awakening. Cthulhu remains23/24.

Own index delta is stored only as already-applied docs/superpowers/patches/2026-10-24-board-artifacts-index.patch because index.ts started dirty with previous prerequisites. Verify git apply --reverse --check --unidiff-zero; never apply twice. GameRoom.test.ts has no current-iteration changes. Full checks cover the combined workspace, not clean checkout without earlier prerequisites.

Next dependency: inspect Artifact applicability to colleague prevention and remaining ordinary-loss callers before a complete Statue reaction/payment/round-use design; both real deck-acquisition five-Clue hooks remain required. Do not whitelist Statue to finish Research prematurely.
