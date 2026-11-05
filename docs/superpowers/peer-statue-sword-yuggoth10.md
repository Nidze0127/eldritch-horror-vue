# Peer Trish, Statue, Sword and Silver Key in Yuggoth 10

The scan of Other World 10 shows an Influence test, with a Clue payment or two Sanity loss on failure; success leads to a Lore test that closes the Gate on success or costs one Sanity on failure. The scanned Grotesque Statue prevents one Sanity-loss effect for a Clue once per round; Sword applies during combat. Trish's ability is documented in the [FFG Reference Guide, p. 13](https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf). Their combined use is inferred from those effects.

The exact-tree Sword guard now permits a living peer Trish when the Key owner also holds the unique Statue. Norman plus peer Trish, self Trish and other same-space Artifacts remain guarded in this combination. The existing Key checkpoint binds the private consent and Statue reaction, physical Clues, source ownership and Gate lifecycle; the documented complete provenance-removal limitation remains.

Engine tests cover consent, physical Clue spending, two dice, Key-discounted Statue protection, Gate closure and tampering at both decisions. A real two-client test exercises the combined reaction, private decisions, unauthorized rejection and owner reconnect. Independent review found no blocking issue.

This iteration depends on the pre-existing dirty engine and room-test foundations. The exact already-applied deltas are `docs/superpowers/patches/2026-11-05-peer-statue-sword-yuggoth-{index,room}.patch`; do not apply them again. Both pass `git apply --reverse --check --unidiff-zero`. Verification covers the combined working tree, not this scoped commit in isolation.

Verification: lint and typecheck 5/5, test 8/8 on retry (server 503), build 5/5, Other World multiplayer 70/70, Playwright default 7/7, Norman 4/4, Spell 2/2. The first full test and first isolated retry failed in the unrelated ordinary encounter test `restores owner discount, rejects peer and corrupted private checkpoint` waiting for a private decision; the next isolated run and full retry passed. The intermittent cause was not established.
