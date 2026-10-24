# Complete Grotesque Statue ability

Status: self-reviewed and self-approved under the automation's explicit authorization. Gameplay implementation is not complete until the plan's acceptance gates pass.

## Intent and approach

Deliver the printed Artifact as one complete supported vertical slice before admitting Cthulhu3 Sea. Actual grotesque_statue.webp viewed this run: gain five Clues when gained from the deck; once per round its holder may spend one Clue to prevent all Sanity loss from one effect.

Use the existing caller checkpoints, extending their source representation with an explicit Artifact discriminant. A new universal asynchronous damage API would require replacing already-tested callers; merely whitelisting Statue would ignore its printed effects. Neither alternative is selected. Keep Assets' discard semantics and order, then offer the recipient's Statue when relevant Sanity loss remains. Colleagues cannot use their Statue for someone else.

## Behavior

Exact canonical descriptors are required: on_gain_from_deck_clues amount5 and once_round_spend_clue_prevent_sanity clueCost1. Validate unique catalog and physical source. Both gainNamedArtifact and successful Puzzle Box top-deck gain award five physical Clues with existing gainCluesFromPool exhaustion/recycle semantics. Unavailable named search still shuffles and gives nothing. Returning/trading a card is not a deck gain. Failures leave the containing command unchanged, including draws, Box discard and RNG-dependent branch consequences.

Before an actual deck acquisition, validate global physical Clue conservation as well as held counts; gainCluesFromPool alone does not establish uniqueness across token collections. Reuse the stricter validateArtifactClues invariant. Pure reward inspection must never call the gain helper or consume shuffle/draw RNG; add a no-RNG assertion at the chosen live optional/top-deck inspection seam. Keep the named Research parser closed to Statue until the separate Cthulhu3 work.

For ordinary Sanity loss, integrate From Bad to Worse, Tide of Despair, standard board Horror and encounter damage_reaction. Preserve simultaneous Health, post-loss Clue discard, seat progression, defeat and Horror-before-Strength timing. A no-Asset holder must still get a Statue offer. Accept spends exactly one distinct held physical Clue and records use independently of Artifact actions; decline spends nothing. Prevent uncapped Sanity loss in full. Health-only loss and printed payments never offer Statue.

The payment requires numeric/physical holding agreement, valid catalog tokens and global physical uniqueness across pool/discard/held/board-bound token collections. Missing pools must not invoke the legacy payment bypass. Revalidate source, recipient, loss and payment on restored decisions, including decline. Private checkpoints, usage and pending decisions survive manual clone, JSON and reconnect. Reset usage at actual round/setup boundaries; duplicate/replayed commands cannot pay twice. Preserve private colleague Item choices and existing owner-only protocol/UI.

## Boundaries

No packages, protocol commands, casting, awakening or other Ancient Ones. No generic Item selection/discard or ambush applicability expansion: those paths remain rejected for held Artifacts. Cthulhu3 Sea stays closed until its separate scan-backed reward implementation. Pure engine remains framework independent. Preserve all pre-existing dirty foundations and exact own applied patch provenance; checks cover the combined workspace.

## Acceptance

Tests must cover both deck gains, unavailable/exhausted/recycled supply and atomic failure; self-only full prevention, colleague Item sequence, simultaneous lethal Health, uncapped Horror before RNG, accept/decline/foreign owner, malformed/duplicate source and Clue holdings, no-Asset offer, twice-per-round rejection/reset, JSON resume/replay, printed cost and Health-only exclusions, and real two-peer private reconnect. Final independent fresh reviewer plus sequential lint/typecheck/test/build and default/Norman/Spell Playwright are required. No completion claim from test-only or descriptor-only work.
