# Named Artifact search

2026-10-24: named Artifact gains now search the conserved private supply and shuffle the remaining cards after the search, including when the unique card is held elsewhere. A valid unsuccessful search succeeds with no gain event. At most one remaining card needs no random input. Missing or invalid shuffle input rejects without applying gains, Pact costs or Clue collection. The existing physical setup shuffle validator is reused; no package added.

Optional encounter reward preflight is pure. Offering/refusing or rejecting another owner does not search or consume Artifact shuffle RNG. Accepting after JSON restoration revalidates the physical inventory and performs one actual search. Puzzle Box random top draws remain separate.

Rule source: Reference Guide printed p6, Gaining Possessions and Conditions, and the Search section: https://images-cdn.fantasyflightgames.com/filer_public/39/c1/39c182c1-6b0d-46c4-b5eb-dd6886b4c798/eh01_reference_guide1.pdf

This iteration adds no supported Artifact IDs or Cthulhu sections. Statue on-gain/prevention remains a separate prerequisite. Parallel Ruby ability work completed in3e489a0 during this run and is excluded from this iteration; its shared source patches also remain applied in the workspace. The next candidate is Cthulhu8 Sea after verifying its actual crop and existing recursive guards. Shared source deltas are recorded as already-applied patches in docs/superpowers/patches/2026-10-24-artifact-search-{index,GameRoomTest}.patch; never apply them twice. These patches depend on the existing working foundation; their context may include concurrent Ruby lines. New tests validate the combined workspace, not a clean checkout lacking applied patches.

Evidence, verification and next steps: docs/superpowers/plans/2026-10-24-artifact-search.md.

2026-10-24 follow-up: the subsequent [Research Ruby](research-ruby.md) iteration completes Cthulhu8 Sea using this search and the Ruby ability. The remaining Cthulhu section is3 Sea, blocked on complete Grotesque Statue on-gain/prevention behavior.
