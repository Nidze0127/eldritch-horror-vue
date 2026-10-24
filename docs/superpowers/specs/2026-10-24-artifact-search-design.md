# Named Artifact search design

2026-10-24. Self-reviewed and approved under the user's delegated authority.

Goal: finish the existing named Artifact search lifecycle before adding printed Artifact abilities. The existing transfer leaves the searched deck unchanged and returns an error when the unique card is held elsewhere. Reference Guide printed p6 (Gaining Possessions and Conditions), the Search section requires shuffling after a named search, including an unsuccessful search. Official source: https://images-cdn.fantasyflightgames.com/filer_public/39/c1/39c182c1-6b0d-46c4-b5eb-dd6886b4c798/eh01_reference_guide1.pdf

Approaches: (1) implement full Statue prevention/on-gain or Ruby extra-action behavior now: larger, cross-context rules; (2) repair the already-live named search lifecycle first: chosen, a concrete prerequisite used by Azathoth5 Sea and future Cthulhu rewards. No new packages, commands, protocol fields or Artifact support IDs.

Design: separate pure named-grant validation from execution. Preflight validates recipient, supported printed effects and complete physical supply without searching/shuffling. Execution removes the requested card if available, then shuffles the remaining private supply with injected EngineContext when at least two cards remain. An unsuccessful valid search succeeds with no gain event but still shuffles. A missing/invalid shuffle rejects atomically with RANDOM_INPUT_REQUIRED; never expose order in errors/events. Preserve successful transfer ownership and defeat conservation. Keep Puzzle Box random top draw untouched. Context is optional for compatibility only when no shuffle is necessary. Unsupported or corrupt inventory rejects before randomness. Validation and execution must each run again on restored choices.

Evidence: viewed Statue and Ruby scans; their printed prevention/on-gain and extra-action behavior is absent. All supportedArtifact callers inspected: grant, Puzzle Box actor/top guards, Tome source and test guards. Only named grants change. Generic board/ambush possession guards and 22/24 Cthulhu coverage remain unchanged.

Tests: direct success and unavailable searches; unsupported/inconsistent supply no RNG; tiny decks; invalid/throwing RNG rollback; serialized optional Research offer/refusal/acceptance, guest ownership, no preflight RNG, hidden order; real two-client room acceptance/unavailability. Full sequential lint/typecheck/test/build and default/Norman/Spell browser configurations.
