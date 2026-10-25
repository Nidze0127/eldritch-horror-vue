# Burden of Greed

Self-reviewed and self-approved under the automation authorization before implementation.

Implement the complete printed yellow01 Event after its icons: each living investigator may discard any number of Item possessions, then loses one Health for each Item still held. Source: actual apps/web/public/cards/mythos/mythos_yellow_01.webp viewed this run. Items include physical Assets and Artifacts; Allies/Spells are not Items. Discarding an Item is optional, the resulting ordinary Health loss is preventable with existing same-space Bandages. Count the loss immediately after the optional discard; using Bandages during the resulting loss does not recalculate that loss.

Approaches: defer to broad Debt reverse support (much larger unrelated branching); implement this independent complete Event with existing Item enumeration, physical discard/recycling and Mythos prevention. Choose the latter. No new packages or blanket possession whitelist. Existing unsupported printed abilities stay closed elsewhere.

Use a private serializable caller checkpoint retaining original card, remaining seats, current seat, exact offered Items/decision ID and fixed loss. Revalidate source identity even when selecting no cards. Owner-only generic multiselect, including zero selections, uses a new narrow continuation. Resolve Health loss once, then resume remaining seats after defeat; never redo optional discards. Keep held Artifact round-use ledgers. Public piles persist normally; no hidden checkpoint/deck reaches peers. Empty single-sided decks recycle immediately with validated shuffle; do not refill Reserve. Invalid source, cursor, random input or stale choice rolls back the command.

Tests: mixed physical Items, all/none/subset, no Items, prevention and fixed count, foreign/stale/duplicate/moved source, JSON, death/remaining seats, invalid shuffle, canonical content and two actual connected peers/reconnect. Full sequential checks and three Playwright configs. Scope excludes Debt, ongoing cards, new Spell/Artifact abilities, awakening. Preserve dirty foundations as exact already-applied patches only.
