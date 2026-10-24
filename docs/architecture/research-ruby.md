Current follow-up: [research-statue.md](research-statue.md) completes Cthulhu3 Sea using the complete Statue abilities; all24 sections bind. Historical scope/verification below remains as recorded.

# Cthulhu 8 Sea Ruby reward

The actual 08.webp crop was visually read by author and independent reviewer. The complete Sea sequence is now supported: collect the bound physical Clue, lose1 ordinary Sanity, resolve the Deep One ambush, and search for Ruby of R'lyeh only after defeating it. The encounter parser admits exactly the already implemented Ruby reward and labels it correctly. Grotesque Statue stays unsupported.

Recursive dynamic preflight validates named Artifact catalogs, exact supported printed descriptors and physical supply before draw/effects/RNG, including nested ambush rewards and restored Will/Strength queues. It reuses pure named-gain validation; no search or shuffle occurs during preflight. Actual victory uses existing conserved search and post-search shuffle, even if Ruby is held elsewhere. No new dependencies or commands.

The collected physical Clue may immediately fund owner-only test rerolls. JSON restoration never repeats collection or the printed Sanity loss. Lethal loss interrupts before combat/reward. Ambushes neither draw nor move physical Monsters. Existing held-Artifact/possession and awakening guards remain. Cthulhu coverage is23/24; readiness is not promoted. Cthulhu3 Sea still needs complete Grotesque Statue on-gain five physical Clues plus optional once-round Sanity prevention.

Preexisting shared dirty index.ts and GameRoom.test.ts include prior Ruby/search prerequisites. Only this iteration's exact already-applied deltas are saved in docs/superpowers/patches/2026-10-24-research-ruby-{index,GameRoomTest}.patch. Never reapply them; reverse --check verifies them. Checks cover the combined working tree, not a clean checkout lacking those prerequisites.

Verification and execution record: docs/superpowers/plans/2026-10-24-research-ruby.md.

Final verification: engine11 new cases and83 focused pass; independent reviewer44/44 with no findings; real two-client room2/2. Sequential lint/typecheck/build5/5, test8/8 (engine1736/content166/protocol22/server316), Playwright default7/7, Norman2/2, Spell2/2. Both own already-applied source patches reverse-check successfully.

2026-10-24 held-Ruby follow-up: Ruby may now be carried through ordinary Location/Research tests after exact descriptor/physical checks. Ambush and Item-discard sections stay closed for a holder, including this card8 Sea ambush; named final reward behavior remains supported. See docs/architecture/held-ruby.md for the repaired missing ordinary held-Artifact guard.

2026-10-24 follow-up: exact unique held Ruby may now be carried through this ambush, including its own unavailable final reward search. Statue ambush reactions and Artifact Item discard stay closed. See docs/architecture/ambush-ruby.md; the earlier blanket guard description is historical.
