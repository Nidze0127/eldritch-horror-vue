Current follow-ups: [research-statue.md](research-statue.md) completes Cthulhu3 Sea using the complete Statue abilities; all24 sections bind. [ambush-statue.md](ambush-statue.md) integrates held Statue prevention into named ambush Horror and Cultist loss. Historical scope/verification below remains as recorded.

# Grotesque Statue ability

The printed front apps/web/public/cards/artifacts/grotesque_statue.webp was visually checked: a deck acquisition gains five Clues; once per round its holder may spend one Clue to prevent all Sanity loss from one effect. Both canonical descriptors must match exactly. This supersedes the implementation gaps in statue-live-continuations.md; Cthulhu3 Sea itself remains closed and coverage stays23/24.

Both actual deck acquisitions now execute physical five-Clue gain: named Artifact search and successful Puzzle Box top draw. Unavailable named search shuffles without a reward; pure offers never draw or shuffle. Global physical Clue conservation is validated before acquisition. Exhaustion grants only remaining supply; discard recycling uses the existing injected shuffle. Puzzle Box finalization now propagates CommandResult failures, rolling back Box discard/draw and Rest completion rather than throwing after mutation.

Existing private ordinary-loss checkpoints carry a discriminated Asset/Statue source. Existing serialized Asset offers without a discriminant remain valid. Asset reactions retain order and ownership; after them the recipient alone may use Statue. Accept retains the Artifact, pays one conserved physical held Clue and prevents the whole remaining Sanity loss. Decline pays nothing. Exact source/catalog, physical uniqueness and payment availability are checked again even on restored decline. Missing pools never use the legacy payment bypass.

The usedStatueIds ledger is private, survives engine manual clones, JSON and room reconnect, and resets at actual round/setup boundaries independently of Artifact actions. No new network command or public private-state field is introduced. Existing owner-only encounter_choice handles the decision.

Integration covers From Bad to Worse (before its post-loss Clue discard), Tide of Despair, standard board Horror before Strength RNG, and ordinary Location/Research damage_reaction even without Assets. Health remains simultaneous and cannot be prevented by Statue. Printed Sanity costs, including accepted optional encounter costs, never offer it; accepted cost nodes retain a private paidCost marker. Restored Artifact action sources remain restricted to actual printed Tome actions.

Ambush and Artifact Item-discard applicability remain closed; Other World/Spell/awakening boundaries are unchanged. The Research parser still rejects Statue rewards until the separate scan-backed Cthulhu3 Sea iteration. No broad possession support is claimed.

Verification runs against the combined dirty workspace with previously applied foundations. The current index.ts/GameRoom.test.ts changes are stored only as exact already-applied own patches; never apply them twice. See the matching2026-10-24-statue-ability plan for evidence and final review.
