# Base-game Mythos reference

Current implementation reference, 26 October 2026, reconciled against `packages/content/src/mythos.ts`, `packages/engine/src/index.ts` and server content wiring in `apps/server/src/rooms/GameRoom.ts`.

There are **28 typed texts out of 51 cards (25 Events and three Ongoing); 23 printed texts remain unsupported**. Typed text does not certify unrestricted execution of the preceding icons, every possession interaction, or a complete game. The `mythos_cards` readiness family remains `needs_review`. Dated architecture/iteration records describe their own historical scope; this document is the current inventory.

## Scans and structured content

Four supplied source sheets under `source-assets/mythos` contain all 51 base-game fronts: 18 green, 21 yellow and 12 blue Rumors. `pnpm mythos:generate` reproduces the WebP fronts under `apps/web/public/cards/mythos` from verified 6-by-3, 3-by-1 and 6-by-2 grids, assigning stable color-sequence IDs.

`packages/content/src/mythos.ts` records stable ID, title, color, card kind, printed left-to-right icon sequence, source coordinates, image path, scan verification and executable-effect status. All fronts, kinds and icon sequences are scan-backed; only the 28 texts below have typed effect descriptors. Rules execute descriptors, never OCR or display text. `packages/content/test/mythos.test.ts` checks composition, unique identities, generated fronts, icon operands and the typed count.

## Live authoritative flow

The authenticated Lead sends `ADVANCE_MYTHOS` during Mythos. The server supplies content and randomness; the engine owns every transition. The command draws when no card is active, otherwise resolves the next printed icon or starts the typed text after all icons finish. An active decision, test or defeat must finish through its own continuation before progress. Unknown/unimplemented text or icons reject; they cannot be skipped to open the replacement window.

Drawing reveals only the top card ID from the initialized private staged deck. It resolves that card's first icon in the same transaction: Advance Omen for green/yellow, Spawn Clues for blue. Missing content, missing required randomness or unsupported awakening rejects without consuming the card. An empty initialized Mythos deck ends the game; an uninitialized deck fails. Another card cannot be drawn while the current card is unresolved.

The persistent `currentMythosIconIndex` enforces printed order:

| Color | Ordered icons | Current boundary |
| --- | --- | --- |
| Green | Advance Omen, Monster Surge, Spawn Clues | Live icon handlers; spawning and Ancient One boundaries still apply |
| Yellow | Advance Omen, Resolve Reckoning, Spawn Gates | Reckoning is a guarded narrow slice, described below |
| Blue | Spawn Clues, then any printed Rumor/Eldritch placements | All printed icons are live. All 12 Rumor texts remain unsupported |

Blue 02/03/06/10 place a Rumor token on the indicated space and then Eldritch tokens on the card. Blue 05/07/09/11 place only a Rumor token, 04/08/12 only Eldritch tokens, and 01 has no placement. Each placement consumes one command. Public `currentRumorTokens` belongs to the revealed card. It is independent of board Eldritch tokens and the green Omen count. The server checks the printed prefix on restore. Completing icons leaves the card revealed pending its text, without activating or discarding it.

The live Omen transition follows comet, constellation, eclipse, constellation clockwise, counting matching active Gates separately for each space entered, including both constellation positions and wraparound. Azathoth's Eldritch tokens on green also advance Doom. Azathoth loses immediately at zero; awakening for the other three Ancient Ones remains guarded. Perplexing Stars and Omen of Good Fortune use their separate typed effects below.

Clue icons use the player-count Reference card and the finite physical pool, recycling discarded Clues when needed. Public opaque board markers bind to physical identities privately. Spawning stops at the component limit. A card's Clue icon cannot be repeated.

Monster Surge spawns the Reference-card count at every active Gate matching the current Omen; with no matching Gate, it opens one Gate with its normal Monster spawn. A depleted normal Monster cup stops further spawns. Spawn Gates uses its Reference-card count and each Gate's normal Monster spawn, with the existing stack/discard recycling lifecycle. Failed supported spawning rejects the whole icon.

The guarded yellow Reckoning requires an unawakened Ancient One with an explicitly empty Reckoning effect list and no on-board Monster with a Reckoning effect. It rejects living investigators holding any Asset, multiple actual Condition triggers, or an unsupported Condition trigger. Exact verified Detained fronts have no Reckoning icon and remain untouched, including alongside one Blessed/Cursed. In the permitted state it first resolves retained Ongoing sources, offering successive Lead choices when more than one remain, then resolves each living investigator's single Blessed/Cursed trigger in Lead order and advances the cursor to Spawn Gates. See ../architecture/detained-reckoning.md. This is not a general Condition/possession/Monster Reckoning implementation; Debt and forced-one Condition events remain unsupported.

See ../architecture/patrolling.md, ../architecture/bankruptcy.md and ../architecture/strange-sightings.md for retained public Ongoing/discard identity, JSON/reconnect and no-recycling lifecycle. Completed Events now enter explicit public Mythos discard; legacy absent arrays do not reconstruct past history.

## Current typed text inventory

These rows identify printed-text execution after icons, under existing caller/content/possession/awakening guards. They do not make arbitrary green/yellow draws fully playable. Physical supplies may be exhausted; missing content and unsupported applicable effects reject rather than inventing rewards.

| ID | Title | Implemented text scope |
| --- | --- | --- |
| mythos_green_01 | Buying Information | Lead tests Influence and gains physical Clues equal to final successes, including owner-only supported rerolls |
| mythos_green_03 | That Which Consumes | Group chooses one active Gate to discard; advance Doom 1 only for a nonmatching symbol |
| mythos_green_04 | Support of the Church | Lead gains a physical Blessed through the existing Condition lifecycle |
| mythos_green_08 | Torn Asunder | Each investigator loses Health equal to matching Gates; with none, advance Omen once |
| mythos_green_10 | Strange Sightings | Retain Ongoing source after icons; forbid all Rest actions until discarded at next Mythos Reckoning, before Conditions |
| mythos_green_11 | Unexpected Betrayal | Each Ally holder loses 3 Health, then discards one selected physical Ally before defeat continuation |
| mythos_green_12 | No Peace for the Fallen | Dispose of defeated sheets' possessions and box their sheets/tokens while retaining unavailable identities; Lead gains Cursed |
| mythos_green_14 | Dimensional Instability | Discard matching active Gates and advance Doom 1 per discarded Gate |
| mythos_green_15 | Driven to Bankruptcy | Discard Reserve on entry, prohibit all runtime placements, then discard itself and place top four Assets at Mythos Reckoning; Lead chooses order among supported Ongoing sources |
| mythos_green_16 | Blood Flows | Lead discards one non-Epic Monster anywhere and loses Health equal to its full toughness at current player count |
| mythos_green_17 | Patrolling the Border | Lead chooses one investigator to become Delayed on entry; at Reckoning every living City investigator tests Observation, failure delays and gains Detained with independent Mark refusals; discard after all seats |
| mythos_green_18 | Calling the Elder Things | Spawn one normal Monster on each distinct Cultist space, stopping at cup exhaustion |
| mythos_yellow_01 | Burden of Greed | Each investigator may discard any number of Item Assets/Artifacts, then loses fixed Health equal to Items retained immediately after selection |
| mythos_yellow_02 | Haunting Nightmares | Each may spend 1 Clue or available Norman substitution to avoid both effects; otherwise lose 2 Sanity, then gain Madness if living |
| mythos_yellow_03 | Treacherous Magic | Each may discard any number of physical Spells; lose Sanity equal to retained Spells, gaining Madness only on actual Sanity loss and if living |
| mythos_yellow_05 | Rally the People | Search Asset deck bottom-first, then discard if needed, for an Ally for Lead; shuffle after search even if none is available; immediately recycle an empty Asset deck before/after the gain |
| mythos_yellow_06 | Everyone Has a Price | Each may gain Debt to discard one previously held non-Debt Condition; otherwise skip |
| mythos_yellow_07 | The World Fights Back | Each chooses recover 2 Health, recover 2 Sanity, discard one normal Monster on their space, or skip; Epic Monsters excluded |
| mythos_yellow_08 | Omen of Good Fortune | Lead chooses any physical Omen space or stays; no Doom for the move |
| mythos_yellow_10 | Desperate Times | Lead may gain Dark Pact instead of advancing Doom 2; unavailable Pact forces Doom |
| mythos_yellow_12 | All For Nothing | Group pays half investigator count rounded up in Clue units, or returns one solved Mystery; no solved Mysteries instead advances Doom 1 |
| mythos_yellow_13 | Perplexing Stars | Move Omen counterclockwise one space, then advance Doom per Gate matching the new symbol |
| mythos_yellow_14 | Heat Wave Singes the Globe | Each becomes Delayed or loses 3 Health; already Delayed cannot choose Delay again |
| mythos_yellow_15 | Arrests Made in Murder Case! | Each living City investigator with a Weapon tests Influence; failure discards one physical Weapon then gains Detained, with Mark's Condition refusal |
| mythos_yellow_16 | Tide of Despair | Each discards a held Blessed or loses 2 Health and 2 Sanity simultaneously |
| mythos_yellow_17 | From Bad to Worse | Each loses Health/Sanity and discards physical Clues according to held Injury/Madness/Deal counts |
| mythos_yellow_20 | The Bermuda Triangle | Roll 1 die per surviving investigator in Lead order; 1–2 moves them to space 8 and Delays them |
| mythos_yellow_21 | Ancient Guardians | Spawn up to 2 physical normal Monsters on the validated Active Expedition; deck and marker do not advance |

The remaining 23 texts are green02/05/06/07/09/13, yellow04/09/11/18/19, and all 12 blue cards. All three green Ongoing texts are typed; all Rumors remain untyped. In particular, the dependency audits for Eyes Everywhere, The World Shakes and Legitimate Banking are not execution support.

## Choices, ordinary losses and completion

Owner-only decisions use existing `RESOLVE_DECISION` authorization and stale-state checks. Private continuations retain the original card and the affected investigator/order, with caller-specific physical source/test bindings across JSON restoration and reconnect. Other clients receive public decision summaries; hidden deck order, Condition backs, Spell copies and physical Clue identities stay server-side. The web panel shows the revealed front/title and icon progress; the Lead's next-step button waits for the pending owner choice.

Integrated ordinary-loss callers support applicable physical prevention through caller-bound checkpoints, including same-space living Bandages/Whiskey holders and the supported Statue reaction. Loss amounts, simultaneous Health/Sanity damage, post-loss effects and defeat ordering follow each caller; preventing Haunting Nightmares' Sanity loss does not cancel Madness, whereas full prevention in Treacherous Magic does. This is not blanket prevention support for every future caller. Clue substitutions and other Sanity payments remain costs and cannot be prevented.

Typed Events finish once, clear the active card and open end-of-Mythos replacement timing unless a terminal result occurs. Lethal personal losses pause for `RESOLVE_DEFEAT` before remaining seats continue; remaining personal effects follow the caller's printed sequence. `BEGIN_NEXT_ROUND` is Lead-owned and requires replacement timing with no unresolved card/decision/test/defeat. It increments the round, resets the applicable round/action usage and starts Action with the first surviving investigator in Lead order.

Detailed boundaries and validation live in the dated architecture records: [Mythos prevention](../architecture/mythos-prevention.md), [Torn Asunder](../architecture/torn-prevention.md), [Blood Flows](../architecture/blood-prevention.md), [Ancient Guardians](../architecture/ancient-guardians.md), [Burden of Greed](../architecture/burden-greed.md), [Haunting Nightmares](../architecture/haunting-nightmares.md), [Treacherous Magic](../architecture/treacherous-magic.md), [Arrests](../architecture/arrests.md) and [All For Nothing](../architecture/all-for-nothing.md). Their dated numerators are historical; use the current inventory above for card counts.

The current inventory includes complete green15 support; readiness remains unchanged. Verification covers the combined workspace with historical already-applied engine/server patches; it does not certify a clean checkout missing those prerequisites.
